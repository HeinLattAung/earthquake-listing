import type { RawQuake } from "../../src/data/usgs.ts";

/** One group of people to tell about one earthquake. */
export type Task =
  | {
      quake: RawQuake;
      /** The magnitude they already know, or 0. */
      before: number;
      /** Every lane reads its own part of the list, so they work at the same time. */
      lane: number;
      lanes: number;
      /** The last person that this lane has reached. */
      after: number;
    }
  | { quake: RawQuake; again: string[]; attempt: number };

export type Env = {
  DB: D1Database;
  QUEUE: Pick<Queue<Task>, "send" | "sendBatch">;
  LIMIT?: RateLimit;
  SITE: string;
  VAPID_PUBLIC: string;
  VAPID_PRIVATE: string;
  /** Without it, only browsers get messages. */
  FIREBASE?: string;
};
