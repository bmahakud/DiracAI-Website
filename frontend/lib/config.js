const localFrontendHosts = ["localhost", "127.0.0.1", "::1"];
const isLocalFrontend =
  typeof window !== "undefined" &&
  localFrontendHosts.includes(window.location.hostname);
const defaultApiUrl =
  isLocalFrontend || process.env.NODE_ENV === "development"
    ? "http://127.0.0.1:8000"
    : "https://diracai.com";

export const API_URL = process.env.NEXT_PUBLIC_API_URL || defaultApiUrl;
