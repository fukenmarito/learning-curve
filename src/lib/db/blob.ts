import "server-only";
import { get, put } from "@vercel/blob";
import { emptyData, makeLocalDB, type Data, type Store } from "./local";
import type { DB } from "./types";

/**
 * The JSON store, kept in a private Vercel Blob instead of a file. Good enough for a site you share
 * with friends before Supabase is set up: reads are cached for a few seconds per server instance,
 * every write puts the whole document back. Set BLOB_READ_WRITE_TOKEN (Vercel adds it when a Blob
 * store is connected to the project).
 */
const PATH = process.env.BLOB_DB_PATH ?? "learning-curve/db.json";
const TTL = 3000;

let data: Data | null = null;
let fetchedAt = 0;
let dirty = false;
let writing: Promise<void> | null = null;

async function pull() {
  if (data && Date.now() - fetchedAt < TTL) return;
  try {
    const res = await get(PATH, { access: "private", useCache: false });
    if (res && res.stream) {
      data = JSON.parse(await new Response(res.stream).text()) as Data;
    } else if (!data) {
      data = emptyData();
      dirty = true;
    }
  } catch (e) {
    if (!data) throw e;
  }
  fetchedAt = Date.now();
}

async function push() {
  if (!dirty || !data) return;
  dirty = false;
  const body = JSON.stringify(data);
  writing = put(PATH, body, { access: "private", addRandomSuffix: false, allowOverwrite: true, contentType: "application/json" }).then(() => undefined);
  await writing;
}

const memStore: Store = {
  load: () => data ?? (data = emptyData()),
  save: () => {
    dirty = true;
  },
};
const inner = makeLocalDB(memStore);

const READ_ONLY = new Set(["listTopics", "searchTopics", "getTopic", "getTopicById", "getContributions", "getContribution", "hasAnonContribution", "getUserContributionForTopic", "listUserContributions", "getStories", "getStory", "listUserStories", "getProfile", "getProfileByUsername", "adminListReported", "adminListTopics"]);

/** Every call pulls the latest document first; mutating calls push it back afterwards. */
export const blobDB: DB = new Proxy(inner, {
  get(target, prop: keyof DB) {
    const fn = target[prop];
    if (typeof fn !== "function") return fn;
    return async (...args: unknown[]) => {
      await pull();
      const r = await (fn as (...a: unknown[]) => Promise<unknown>).apply(target, args);
      if (!READ_ONLY.has(prop)) await push();
      return r;
    };
  },
}) as DB;
