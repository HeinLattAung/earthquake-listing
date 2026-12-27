import { ALERT_MAGNITUDES, isNews, isSameEvent } from "../../src/core/alerts.ts";
import type { Earthquake, Point } from "../../src/core/earthquake.ts";
import { readAnywhere, usgsUrl } from "../../src/data/usgs.ts";
import { deliver, type Outcome } from "./deliver.ts";
import type { Env, Task } from "./env.ts";
import { messageAbout } from "./message.ts";
import { countFor, nextFor, remove, those } from "./subscribers.ts";

/** USGS can list an earthquake hours later. After this it is not news any more. */
const NEWS_FOR = 3 * 3600;
/** Groups work at the same time in so many lanes, when there are enough people. */
const LANES = 8;
/** Encrypting for 20 people took 5 to 13 milliseconds on a Mac, and a free invocation has 10. */
const GROUP = 8;
const ATTEMPTS = 3;
/** A free invocation may ask the database and the queue 50 times. The rest waits for the next minute. */
const MOST_AT_ONCE = 12;

type Sent = Pick<Earthquake, "id" | "time" | "magnitude"> & Point;

/** Runs every minute, for the whole world at once. */
export async function lookAtUsgs(env: Env, now: number): Promise<void> {
  const from = now - NEWS_FOR;
  const response = await fetch(usgsUrl({}, from, undefined, ALERT_MAGNITUDES[0]), {
    signal: AbortSignal.timeout(25_000),
  });
  if (!response.ok) throw new Error(`USGS answered ${response.status}`);
  const quakes = readAnywhere(await response.json()).filter(({ time }) => time > from);

  if (quakes.length > 0) {
    const { results } = await env.DB.prepare("SELECT * FROM sent").all<Sent>();
    const news = quakes
      .map((quake) => ({ quake, known: results.find((other) => isSameEvent(other, quake)) }))
      .filter(({ quake, known }) => isNews(quake.magnitude, known?.magnitude ?? 0))
      // After many at once, the strongest matter most.
      .sort((a, b) => b.quake.magnitude - a.quake.magnitude);
    for (const { quake, known } of news.slice(0, MOST_AT_ONCE)) {
      // Under its first name, so that a correction replaces the first message.
      const sent = { ...quake, id: known?.id ?? quake.id };
      const before = known?.magnitude ?? 0;
      // Somewhere in the world there is one every 40 minutes, and mostly nobody has chosen that place.
      const lanes = Math.min(LANES, Math.ceil((await countFor(env, sent, before)) / GROUP));
      if (lanes > 0) {
        const task = { quake: sent, before, lanes, after: 0 };
        await env.QUEUE.sendBatch(Array.from({ length: lanes }, (_, lane) => ({ body: { ...task, lane } })));
      }
      // Afterwards: if this fails, people hear about it twice. The other way round they would never hear about it.
      await env.DB.prepare(
        `INSERT INTO sent (id, time, longitude, latitude, magnitude) VALUES (?, ?, ?, ?, ?)
         ON CONFLICT (id) DO UPDATE SET magnitude = excluded.magnitude`,
      )
        .bind(sent.id, sent.time, sent.longitude, sent.latitude, sent.magnitude)
        .run();
    }
  }
  await env.DB.batch([
    env.DB.prepare(
      "INSERT INTO state VALUES ('checkedAt', ?) ON CONFLICT (name) DO UPDATE SET value = excluded.value",
    ).bind(now),
    env.DB.prepare("DELETE FROM sent WHERE time < ?").bind(from - 3600),
  ]);
}

/** Tells one small group, and leaves the next group to the queue. */
export async function tell(env: Env, task: Task): Promise<void> {
  const { quake } = task;
  const isAgain = "again" in task;
  const people = isAgain
    ? await those(env, task.again)
    : await nextFor(env, quake, task.before, { ...task, count: GROUP });
  if (!isAgain && people.length === GROUP) await env.QUEUE.send({ ...task, after: people.at(-1)!.number });

  const outcomes = await Promise.all(people.map((to) => deliver(env, to, messageAbout(quake, to))));
  const those_ = (outcome: Outcome) => people.filter((_, i) => outcomes[i] === outcome).map(({ address }) => address);
  const gone = those_("gone");
  if (gone.length > 0) await remove(env, gone);
  const again = those_("later");
  const attempt = isAgain ? task.attempt + 1 : 1;
  if (again.length > 0 && attempt < ATTEMPTS) {
    await env.QUEUE.send({ quake, again, attempt }, { delaySeconds: 60 * attempt });
  }
}
