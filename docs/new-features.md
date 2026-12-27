# Plan: three new features

**Status: step 1 is done, step 2 is ready to look at.** Approved on 2026-12-27. As in the [redesign](roadmap.md): one step at a time, check in a browser, show the result, get approval, continue. Everything stays free to run, and [DESIGN.md](../DESIGN.md) decides the look.

| Feature              | The question it answers                      | New address             |
| -------------------- | -------------------------------------------- | ----------------------- |
| **Near me**          | Was that near me? What has happened here?    | `/near`                 |
| **What to do**       | It is shaking, or it just stopped. What now? | `/safety`               |
| **Did you feel it?** | Did others feel it too, and how strongly?    | On each earthquake page |

All three in English and Burmese, on phone and desktop.

## 1. Near me

**What a visitor sees**

1. A choice: type a town, or press "Use my location".
2. A sentence: "The latest earthquake near Mandalay was 74 km away", with its magnitude and time. The nearest one comes below it.
3. A map of the surroundings with a circle, and a list with distance, depth, magnitude and time. Sort by newest, nearest or strongest. Choose 50, 100 or 200 km, and 1 year, 10 years or since 1900.

**How it works**

- **The location never leaves the phone.** The distances are worked out in the browser, from the list the site already sends. The location is not saved and not put in the link. A chosen town is remembered on the device, and its link can be shared.
- The browser asks for the location only after the button is pressed. If the visitor says no, or it fails, the town search is right there.
- It searches all the towns the site knows, not only the 13 cities in "Your city". The town chosen here also becomes "Your city" elsewhere.
- Far outside Myanmar, it says that the site only covers Myanmar.
- An empty result says that USGS lists few earthquakes below magnitude 4 here. It never says or suggests "you are safe".

**Mostly there already:** distances, town search, "within 100 km of" on the history page, and the map of the surroundings on the earthquake page.

## 2. What to do

**What a visitor sees,** in this order, because someone may open it while the ground is moving:

1. **Now, during the shaking.** Indoors, outdoors, in bed, in a car, in a wheelchair. Few words, large letters.
2. **When it stops.** Leave a damaged building by the stairs, never the lift. Fire, gas and fallen power lines. Expect more shaking. On the coast, go to high ground without waiting for a warning.
3. **Before the next one.** Safe places in each room, a bag for three days, a meeting place.

**It works without a connection** after the first visit to the site, because networks often fail after a strong earthquake. Only this page is kept on the phone. Earthquake lists are not, so an old list can never look like a new one.

The red band for a strong earthquake links to this page.

**Where the advice comes from**

- The Red Cross (IFRC), UNICEF Myanmar, Ready.gov and the Earthquake Country Alliance. Each is named and linked.
- **We write our own sentences.** UNICEF does not allow copying or translating its text without written permission. We link to its Burmese page.
- **The sources do not say the same about brick and mud houses.** The usual rule is to stay inside and protect your head. The Red Cross gives one exception: on the ground floor of an adobe (mud-brick) house with a heavy roof, go out at once if a clear space is close. The Earthquake Country Alliance says the same. Ready.gov does not mention it. The page will state the rule first and then this exception, in the Red Cross's narrow form. It will not stretch it to all brick houses.
- No emergency phone numbers, unless an official source for Myanmar confirms them.

**A native reader must check the Burmese before this page goes live.** On other pages a clumsy sentence is a blemish. Here it could hurt someone. Until then only the English page is online, with a link to UNICEF's Burmese page.

## 3. Did you feel it?

**What a visitor sees** on the page of an earthquake from the last 30 days:

1. "Did you feel it?" with six answers, each with a plain description: not felt, weak, light, strong, very strong, damage.
2. Their town, already filled in if they chose one. Then send. No name, no account, no free text.
3. The result: "14 visitors reported from 5 towns", a map with one mark for each town, and a list.

**Why, when USGS already asks?** In the last year, 29 of 149 earthquakes in this area have any report at USGS. A short question in Burmese may reach people that a long scientific form does not. The link to USGS stays, because its scientists use those answers.

**Honest numbers**

- Always "visitors reported", with "not checked" beside it, and never mixed with the USGS numbers.
- A town shows a strength only after 3 reports. It is the middle answer, so one false report changes little.
- "Not felt" counts. It shows where the shaking ended.

**Privacy.** Stored: the earthquake, the town, the answer and the time. Not stored: name, exact location, IP address or anything about the device. The page says so in one sentence.

**Against false reports.** One report for each earthquake on each device, a limit on how many can come from one connection, and a check on the server that the earthquake and the town exist. The limit must be generous, because many phones in Myanmar may share one connection. This stops casual abuse, not a determined person. I can hide the reports of one earthquake if needed.

**Where the reports are kept.** This is the first feature that needs a database. I recommend **Neon**, free plan:

| Checked on 2026-12-27 | Neon free plan                                         |
| --------------------- | ------------------------------------------------------ |
| Price                 | $0, not a trial, no card                               |
| Space                 | 1 GB, enough for millions of reports of this size      |
| When a limit is hit   | It stops until the next month. It does not send a bill |
| When nobody uses it   | It sleeps and wakes up again. It is not deleted        |
| Place                 | Singapore, the same as the site                        |

- The tightest limit is 100 hours of computing a month. Visitors will therefore read a saved copy of the totals, and only a new report wakes the database.
- **If the database is down, the rest of the site does not notice.** Only this section says that reports are not available.
- **You would create the account,** because it is yours. Directly at neon.com, not through Vercel, so that it has no connection to Vercel's billing.

**"I just felt shaking."** People come within minutes, but USGS may not list the earthquake yet. Then there is nothing to report on. So the main screen can take a report with a town and a time, and add it to the right earthquake when that appears. If none appears within a day, the report is deleted. This is the hardest part, so it is a step of its own and can be left out.

## Steps

| Step | What                                                                                                                    | You get                                                                               |
| ---- | ----------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| 1    | **Design.** The three screens as a prototype, and the header with more links                                            | Something to look at and choose from. The safety text in Burmese, for a native reader |
| 2    | **Near me**                                                                                                             | Live after your OK                                                                    |
| 3    | **What to do,** also without a connection                                                                               | English live after your OK. Burmese after the native reader                           |
| 4    | **Did you feel it?** Database, question, results                                                                        | Live after your OK. You create the Neon account first                                 |
| 5    | **"I just felt shaking"** (optional)                                                                                    | Live after your OK                                                                    |
| 6    | **Review.** Keyboard, screen reader, contrast, slow connection, a burst of reports as after a strong earthquake, README | A list of what was found and fixed                                                    |

- The safety text comes in step 1 because the reader may need time.
- Each step is built on its own branch. The live site changes only when you say so.
- Every step adds tests in both languages. Tests never write to the real database.

**The header is a real problem to solve in step 1.** On a small phone, "Now", "History" and "မြန်မာ" already fill the line. My suggestion: on phones, the name on the first line and the links on a second.

### 1. Design

Done. You chose the **bar at the bottom** for phones. [How to open the prototype, and what there was to choose](design/features/README.md). What changed from the plan:

- **Near me leads with the latest earthquake, not the nearest.** The nearest one to Mandalay in 10 years is a magnitude 3.5 from April 2025. Someone who just felt shaking wants to know what happened now. The nearest is the second sentence.
- **The motorbike is missing from the safety page.** None of the sources says what to do on one, so it is a question for the native reader.
- The safety text for the native reader is `docs/burmese-safety.md`. It is not in the repository until it is approved.

### 2. Near me

Ready to look at, not live yet. `/near` and `/my/near`, and the bottom bar on every page.

- A test looks at everything the page sends and stores: the location is in none of it.
- **One town is left out here:** Bamboo Flat in India, 494 km away. The list has no earthquakes around it, so it would look as if nothing ever happens there.
- Kyaukse and other small towns now also work as "Your city" on the other pages.
- "What to do" joins the bar in step 3. The app has it already, and its English text is ready in `src/words/safety.ts`.
- The new Burmese sentences are in [burmese.md](burmese.md) for the native reader.
- Not checked: a real phone, a screen reader, and browsers other than Chrome.

## Not included

- Alerts and warnings. The site is not a warning service.
- Comments, photos and accounts. They need someone to check them every day.
- "How strong was it where I live?" as a calculated number. It would look more certain than it is.

## Risks

- **A burst of visitors after a strong earthquake** can reach a free limit. On Vercel's free plan, a feature that passes its limit can stop for up to 30 days. Saved totals and small answers keep us far from it on normal days. Step 6 measures it.
- **Vercel's free plan is for non-commercial use.** The site must not earn money there.
- **Few reports.** On most days nobody will report anything, so the empty state must look normal, not broken.

## Decisions for you

1. **Is "I just felt shaking" (step 5) in?** I suggest deciding after step 4, when we see whether people report at all.
2. **Who can read the Burmese safety text?** The page cannot go live in Burmese without this.
3. **Is a Neon account fine?** Only needed before step 4.

## Sources

- [IFRC, Public awareness and public education for disaster risk reduction: Earthquakes](https://www.ifrc.org/sites/default/files/2021-06/13-EARTHQUAKE-HR.pdf)
- UNICEF Myanmar, updated 2026-07-06: [English](https://www.unicef.org/myanmar/earthquake-safety-information-en), [Burmese](https://www.unicef.org/myanmar/my/ParentingHub/earthquake-safety-information), [terms](https://www.unicef.org/legal)
- [Ready.gov, Earthquakes](https://www.ready.gov/earthquakes)
- Earthquake Country Alliance: [Drop, cover, and hold on](https://www.earthquakecountry.org/dropcoverholdon/), [Step 5](https://www.earthquakecountry.org/step5/)
- Neon: [pricing](https://neon.com/pricing), [plans](https://neon.com/docs/introduction/plans), [regions](https://neon.com/docs/introduction/regions)
- Vercel: [Hobby plan](https://vercel.com/docs/plans/hobby), [rate limiting](https://vercel.com/docs/vercel-firewall/vercel-waf/rate-limiting), [fair use](https://vercel.com/docs/limits/fair-use-guidelines)
- USGS catalogue, read on 2026-12-27: longitude 91 to 102, latitude 9 to 29, all magnitudes, since 2025-12-27

Not found: earthquake advice from Myanmar's Department of Meteorology and Hydrology or the Myanmar Red Cross. If the native reader knows one, it goes first in the list.
