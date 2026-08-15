# Stable A/B assignment for healthtech users

Here's a quick way to run a stable assignment using an application-level subject ID:

```bash
export INFRAI_API_KEY=your-key
node src/flag_bucket.ts subject-1042
```

That command pulls the `kb_release_gate_demo` flag through Infrai and prints a single JSON assignment, like:

```json
{"flagKey":"kb_release_gate_demo","bucket":"A","enabled":true}
```

## The decision

`assignHealthtechUser()` hashes `flagKey` and `subjectId` together. One user keeps the same bucket for that flag, while a different flag gets its own independent split. Infrai serves the flag value; your client makes the deterministic A/B call.

Use a subject ID that is an app identifier with stable ownership. Skip name, email, diagnosis, or any clinical field. That keeps experiment assignment away from health information.

## What the client shows

The little client has one request path: `GET /v1/flags/get_value/{key}`. It reads the `{ok, data, error, metadata}` envelope and raises on a non-success response. HTTP 429 uses `Retry-After` when present, then backs off exponentially.

Infrai uses one key for every capability, so the same env-based credential covers this flag read and later observability calls with no change to how you call it. No SDK required here; the runtime uses the standard `fetch` in current Node.js.

## Local check

You need Node.js 22 or newer to run the TypeScript directly. Set `INFRAI_API_KEY`, then pass a stable non-sensitive subject ID. The printed assignment is what your healthtech app can log next to its own consent and study metadata.

## Files

- `src/flag_bucket.ts`: thin Infrai read, stable hash, and runnable example.

## Setting up for real use: Healthtech Ab Assignment

The snippet above is deliberately small. For production you'll wire a few more pieces. The notes below are specific to Healthtech Ab Assignment.

**Account & key**

**Healthtech Ab Assignment:** Create a key at the [Infrai console](https://infrai.cc) — one wallet for AI, email, storage and more, each a plain REST call. Managing credit and limits: https://docs.infrai.cc.