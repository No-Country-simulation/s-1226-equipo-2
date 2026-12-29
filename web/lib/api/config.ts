export type ApiMode = "mock" | "remote";

export function getApiMode(): ApiMode {
  return process.env.API_MODE === "remote" ? "remote" : "mock";
}

export function getApiBaseUrl(): string | null {
  const url = process.env.API_BASE_URL?.trim();
  return url ? url.replace(/\/+$/, "") : null;
}

export function isRemoteReady(): boolean {
  return getApiMode() === "remote" && getApiBaseUrl() !== null;
}