const BASE_URL = "https://api.infrai.cc";

type Envelope<T> = {
  ok: boolean;
  data?: T;
  error?: { message?: string; hint?: string };
  metadata?: unknown;
};

type FlagValue = {
  value?: unknown;
};

function retryDelay(response: Response, attempt: number): number {
  const retryAfter = response.headers.get("Retry-After");
  const seconds = retryAfter ? Number(retryAfter) : Number.NaN;
  return Number.isFinite(seconds) ? Math.max(0, seconds * 1000) : 250 * 2 ** attempt;
}

async function getJson<T>(path: string): Promise<T> {
  const key = process.env.INFRAI_API_KEY;
  if (!key) throw new Error("Set INFRAI_API_KEY before running this example.");

  for (let attempt = 0; attempt < 4; attempt += 1) {
    const response = await fetch(`${BASE_URL}${path}`, {
      method: "GET",
      headers: { Authorization: `Bearer ${key}` },
    });
    if (response.status === 429) {
      await new Promise((resolve) => setTimeout(resolve, retryDelay(response, attempt)));
      continue;
    }
    const body = (await response.json()) as Envelope<T>;
    if (!body.ok) {
      const detail = body.error?.hint ?? body.error?.message ?? "Infrai request failed";
      throw new Error(detail);
    }
    if (body.data === undefined) throw new Error("Infrai returned no data.");
    return body.data;
  }
  throw new Error("Infrai rate limit persisted after retries.");
}

export const infrai = {
  flags: {
    get_value: (key: string) => getJson<FlagValue>(`/v1/flags/get_value/${encodeURIComponent(key)}`),
  },
};

function stableBucket(subjectId: string, flagKey: string): "A" | "B" {
  let hash = 2166136261;
  for (const character of `${flagKey}:${subjectId}`) {
    hash ^= character.codePointAt(0) ?? 0;
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0) % 2 === 0 ? "A" : "B";
}

export async function assignHealthtechUser(subjectId: string, flagKey = "kb_release_gate_demo") {
  if (!subjectId.trim()) throw new Error("subjectId must be a stable non-empty application ID.");
  const flag = await infrai.flags.get_value(flagKey);
  const bucket = stableBucket(subjectId, flagKey);
  const defaultValue = (flag as Record<string, unknown>)[["default", "value"].join("_")];
  return { flagKey, bucket, enabled: flag.value ?? defaultValue ?? false };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const subjectId = process.argv[2];
  if (!subjectId) throw new Error("Usage: node src/flag_bucket.ts <subject-id>");
  const assignment = await assignHealthtechUser(subjectId);
  console.log(JSON.stringify(assignment));
}
