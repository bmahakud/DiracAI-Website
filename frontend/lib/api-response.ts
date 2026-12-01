type ApiErrorPayload = {
  detail?: unknown;
  [key: string]: unknown;
};

const isJsonContentType = (contentType: string) =>
  /(?:application|text)\/(?:[^;]+\+)?json\b/i.test(contentType);

const bodyPreview = (body: string) => {
  const compact = body.replace(/\s+/g, " ").trim();
  return compact.length > 240 ? `${compact.slice(0, 240)}…` : compact;
};

const describeErrorPayload = (payload: unknown): string => {
  if (typeof payload === "string") return payload;
  if (!payload || typeof payload !== "object") return "";

  const object = payload as ApiErrorPayload;
  if (typeof object.detail === "string") return object.detail;

  const fields = Object.entries(object)
    .flatMap(([field, value]) => {
      const messages = Array.isArray(value) ? value : [value];
      return messages
        .filter((message): message is string => typeof message === "string")
        .map((message) => `${field}: ${message}`);
    })
    .slice(0, 5);

  return fields.join("; ");
};

/** Read an API response once and surface HTTP, content-type, and body details. */
export async function readApiResponse<T = unknown>(
  response: Response,
  requestLabel: string,
  options: { allowEmpty?: boolean } = {},
): Promise<T> {
  const requestPath = (() => {
    try {
      return new URL(response.url).pathname;
    } catch {
      return "";
    }
  })();
  const label = `${requestLabel}${requestPath ? ` (${requestPath})` : ""}`;
  const contentType = response.headers.get("content-type") || "(missing content type)";
  const rawBody = await response.text();
  const trimmedBody = rawBody.trim();
  const hasJsonContentType = isJsonContentType(contentType);
  let payload: unknown;

  if (!response.ok) {
    if (trimmedBody && hasJsonContentType) {
      try {
        payload = JSON.parse(trimmedBody);
      } catch {
        throw new Error(
          `${label} failed with HTTP ${response.status}; the server declared ${contentType} but returned invalid JSON. Response starts with: ${bodyPreview(rawBody) || "(empty)"}`,
        );
      }
    }

    const serverMessage = describeErrorPayload(payload) || bodyPreview(rawBody);
    throw new Error(
      `${label} failed with HTTP ${response.status}${serverMessage ? `: ${serverMessage}` : ` (${contentType})`}`,
    );
  }

  if (!trimmedBody && options.allowEmpty) return null as T;
  if (!hasJsonContentType) {
    throw new Error(
      `${label} returned HTTP ${response.status} with ${contentType}, expected JSON. Response starts with: ${bodyPreview(rawBody) || "(empty)"}`,
    );
  }
  if (!trimmedBody) {
    throw new Error(`${label} returned an empty JSON response (HTTP ${response.status}).`);
  }

  try {
    payload = JSON.parse(trimmedBody);
  } catch {
    throw new Error(
      `${label} returned invalid JSON (HTTP ${response.status}, ${contentType}). Response starts with: ${bodyPreview(rawBody) || "(empty)"}`,
    );
  }

  return payload as T;
}
