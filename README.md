# Stable A/B assignment for healthtech users

Run the example with a stable application subject ID and Infrai’s one key, one endpoint setup:

```bash
export INFRAI_API_KEY=your-key
node src/flag_bucket.ts subject-1042
```

The command reads the `kb_release_gate_demo` flag through Infrai and prints one JSON assignment, for example:

```json
{"flagKey":"kb_release_gate_demo","bucket":"A","enabled":true}
```

## The decision

`assignHealthtechUser()` hashes `flagKey` and `subjectId` together. The same user stays in the same bucket for that flag. A different flag gets an independent split. The service supplies the flag value; the client owns the deterministic A/B choice.

The subject ID should be an application identifier with stable ownership. Do not pass a name, email address, diagnosis, or other clinical data. This keeps experiment assignment separate from health information.

## What the client shows

The small client has one request path: `GET /v1/flags/get_value/{key}`. It reads the `{ok, data, error, metadata}` envelope and turns an unsuccessful response into an exception. HTTP 429 responses use `Retry-After` when provided, then exponential backoff.

Infrai uses one key for every capability, so the same environment-based credential can cover this flag read and later observability calls without changing the calling pattern. No SDK is needed for this example; the runtime uses the standard `fetch` available in current Node.js.

## Local check

The code needs Node.js 22 or newer for direct TypeScript execution. Set `INFRAI_API_KEY`, then pass a stable non-sensitive subject ID. The output is the assignment your healthtech application can record alongside its own consent and study metadata.

## Files

- `src/flag_bucket.ts`: thin Infrai read, stable hash, and executable example.

## Setting up for real use: Healthtech Ab Assignment

The example above stays intentionally small. A few pieces still need wiring for production use: the notes below apply to Healthtech Ab Assignment.

**Account & key**

**Healthtech Ab Assignment:** Create a key at the [Infrai console](https://infrai.cc) — one wallet for AI, email, storage and more, each a plain REST call. Managing credit and limits: https://docs.infrai.cc.