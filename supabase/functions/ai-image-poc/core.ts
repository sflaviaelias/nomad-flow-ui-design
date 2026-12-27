// Isolated manual experiment, not a public app endpoint.
const MODEL = "gpt-image-2.6-flare";
const SIZE = "1536x864";
const QUALITY = "medium";
export function buildPrompt(city: string, country: string) {
  return `Create ONE standalone 16:9 panoramic cover illustration for Go Nomad, a cohesive editorial travel collection, depicting ${city}, ${country}. Art direction: softly abstract watercolor urban/travel sketch on subtly textured warm ivory paper. Use a restrained, muted terracotta, sage/olive green, warm ochre, beige and dusty blue watercolor palette; no loud saturated colors. Introduce a modest abstraction: simplified silhouettes, large translucent overlapping watercolor washes, expressive loose fine sepia ink lines, softly broken edges, economical details, some painted forms dissolving into blank paper. Keep a single recognizable central landmark or natural feature, a clear foreground/midground/background, and a few authentic local features. Avoid both photorealism and fully abstract painting; a viewer should still recognize the destination. Keep a consistent degree of simplification, scale of forms, low contrast and airy composition as a cohesive set. No typography, text, labels, border, frame, collage, logo, or invented landmarks. Edge-to-edge wide composition with generous visual breathing room.`;
}

// This manual POC only accepts short place labels, not arbitrary prompt fields.
function parsePlace(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const name = value.normalize("NFC").trim().replace(/ +/g, " ");
  if (name.length < 1 || name.length > 80 || !/\p{L}/u.test(name) ||
      !/^[\p{L}\p{M}\p{N} .’'ʻʼ-]+$/u.test(name)) return null;
  return name;
}

type ReadEnv = (name: string) => string | undefined;
type ProviderResponse = {
  data?: { b64_json?: string }[];
  usage?: { input_tokens?: number; output_tokens?: number; total_tokens?: number };
  error?: { code?: unknown; type?: unknown };
};

function reply(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
}

function sameToken(expected: string, provided: string | null): boolean {
  if (!provided || expected.length < 32 || provided.length !== expected.length) return false;
  let mismatch = 0;
  for (let i = 0; i < expected.length; i++) mismatch |= expected.charCodeAt(i) ^ provided.charCodeAt(i);
  return mismatch === 0;
}

function isAuthorizedOperator(req: Request, env: ReadEnv): boolean {
  // A dedicated token grants access only to this isolated POC, not project administration.
  const pocToken = env("AI_IMAGE_POC_TOKEN");
  if (pocToken && sameToken(pocToken, req.headers.get("x-poc-token"))) return true;
  const legacy = env("SUPABASE_SERVICE_ROLE_KEY");
  if (legacy && (req.headers.get("authorization") === `Bearer ${legacy}` || req.headers.get("apikey") === legacy)) return true;
  // New API keys belong in apikey. Only accept the project's default privileged key.
  const raw = env("SUPABASE_SECRET_KEYS");
  if (raw) {
    try {
      const secret = JSON.parse(raw)?.default;
      if (typeof secret === "string" && secret.length > 0 && req.headers.get("apikey") === secret) return true;
    } catch { /* Fail closed if malformed. */ }
  }
  return false;
}

function safeCode(value: unknown) {
  return typeof value === "string" && /^[a-zA-Z0-9_.-]{1,100}$/.test(value) ? value : null;
}

export function estimatedCost(usage: ProviderResponse["usage"]) {
  const input = usage?.input_tokens;
  const output = usage?.output_tokens;
  if (typeof input !== "number" || typeof output !== "number" ||
      !Number.isFinite(input) || !Number.isFinite(output) || input < 0 || output < 0) return null;
  // Text-only input; published rates for Flare as of 2026-12-27.
  return Math.round((input * 5 + output * 30)) / 1_000_000;
}

export async function handleRequest(req: Request, env: ReadEnv, call: typeof fetch = fetch) {
  if (req.method !== "POST") return reply({ error: "method_not_allowed" }, 405);
  if (!isAuthorizedOperator(req, env)) {
    const configured = env("AI_IMAGE_POC_TOKEN");
    const provided = req.headers.get("x-poc-token");
    // Diagnostic booleans only. Never log the token, the caller's headers, or secret length.
    console.warn(JSON.stringify({
      event: "ai_image_poc_auth_denied",
      token_configured: Boolean(configured),
      configured_token_meets_minimum: typeof configured === "string" && configured.length >= 32,
      token_header_received: Boolean(provided),
      token_lengths_match: Boolean(configured && provided && configured.length === provided.length),
    }));
    return reply({ error: "poc_access_required" }, 403);
  }
  let body: unknown;
  try { body = await req.json(); } catch { return reply({ error: "invalid_json" }, 400); }
  if (!body || typeof body !== "object") return reply({ error: "invalid_body" }, 400);
  const action = (body as { action?: unknown }).action;
  const apiKey = env("OPENAI_API_KEY");
  if (action === "check") return reply({
    status: "ready", key_configured: Boolean(apiKey), model: MODEL, required_generation_fields: ["city", "country"],
    prompt_version: "watercolor-v2", size: SIZE, quality: QUALITY, paid_request: false,
  });
  if (action !== "generate-one-image") return reply({ error: "explicit_generation_confirmation_required" }, 400);
  const destination = body as { city?: unknown; country?: unknown };
  const city = parsePlace(destination.city);
  const country = parsePlace(destination.country);
  if (!city || !country) return reply({ error: "valid_city_and_country_required" }, 400);
  if (!apiKey) return reply({ error: "openai_key_not_configured" }, 503);
  const prompt = buildPrompt(city, country);
  const start = performance.now();
  let providerRequestId: string | null = null;
  try {
    // Exactly one provider request. City/country are the only variable prompt fields; no automatic retries.
    const response = await call("https://api.openai.com/v1/images/generations", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        model: MODEL, prompt, n: 1, size: SIZE, quality: QUALITY,
        output_format: "webp", output_compression: 85, background: "opaque",
      }),
      signal: AbortSignal.timeout(120_000),
    });
    providerRequestId = response.headers.get("x-request-id");
    let result: ProviderResponse;
    try { result = await response.json(); } catch {
      return reply({ error: "invalid_provider_response", provider_status: response.status,
        provider_request_id: providerRequestId, elapsed_ms: Math.round(performance.now() - start) }, 502);
    }
    const metrics = {
      model: MODEL, prompt_version: "watercolor-v2", city, country,
      size: SIZE, quality: QUALITY, elapsed_ms: Math.round(performance.now() - start),
      provider_status: response.status, provider_request_id: providerRequestId,
    };
    if (!response.ok) return reply({
      error: "provider_error", provider_error_code: safeCode(result?.error?.code),
      provider_error_type: safeCode(result?.error?.type), ...metrics,
    }, 502);
    const image = result?.data?.[0]?.b64_json;
    if (typeof image !== "string" || !image) return reply({ error: "image_missing", ...metrics }, 502);
    const payload = {
      status: "generated", ...metrics, usage: result.usage ?? null,
      estimated_cost_usd: estimatedCost(result.usage), mime_type: "image/webp",
    };
    // Log only sanitized metrics; never log secrets, arbitrary provider errors, or image bytes.
    console.log(JSON.stringify({ event: "ai_image_poc_generated", ...payload }));
    return reply({ ...payload, image_base64: image });
  } catch (err) {
    const timedOut = err instanceof Error && (err.name === "TimeoutError" || err.name === "AbortError");
    return reply({ error: timedOut ? "provider_timeout" : "provider_network_error",
      provider_request_id: providerRequestId, elapsed_ms: Math.round(performance.now() - start) }, timedOut ? 504 : 502);
  }
}
