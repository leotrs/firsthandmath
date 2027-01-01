// The place to which the recording booth sends a recording, a Netlify function with a private store behind it.
// site/booth.py fills in the two secret words: one for the phone, which can only send, and one for this
// computer, which can list, fetch and delete.
import { getStore } from "@netlify/blobs";

const SEND = "__SEND__";
const FETCH = "__FETCH__";
const KINDS = { "audio/mp4": "m4a", "audio/webm": "webm", "audio/ogg": "ogg" };
// A function takes at most 6 MB, and some of that is lost in transport, so a long recording comes in parts.
const LARGEST = 4_000_000;

export default async (request, { params }) => {
  const store = getStore({ name: "takes", consistency: "strong" });
  const query = new URL(request.url).searchParams;
  if (params.word === SEND && request.method === "POST") {
    const ending = KINDS[(request.headers.get("content-type") ?? "").split(";")[0]];
    const [name, at, part, of] = ["name", "at", "part", "of"].map((k) => query.get(k) ?? "");
    if (!ending || !/^[a-z]{1,20}$/.test(name) || !/^\d{8}-\d{6}$/.test(at) || !/^\d{1,2}$/.test(part) || !/^\d{1,2}$/.test(of)) return new Response("", { status: 400 });
    const sound = await request.arrayBuffer();
    if (!sound.byteLength || sound.byteLength > LARGEST) return new Response("", { status: 413 });
    await store.set(`short-${name}-${at}.${ending}/${part.padStart(2, "0")}-of-${of.padStart(2, "0")}`, sound);
    return new Response(String(sound.byteLength));
  }
  if (params.word === FETCH) {
    const key = query.get("key");
    if (request.method === "GET" && !key) return Response.json((await store.list()).blobs.map((b) => b.key));
    if (request.method === "GET") {
      const sound = await store.get(key, { type: "arrayBuffer" });
      return sound ? new Response(sound) : new Response("", { status: 404 });
    }
    if (request.method === "DELETE" && key) {
      await store.delete(key);
      return new Response("");
    }
  }
  return new Response("", { status: 404 });
};

export const config = { path: "/take/:word" };
