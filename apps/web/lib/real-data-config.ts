export class RealDataConfigurationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "RealDataConfigurationError";
  }
}

const localHosts = new Set(["localhost", "127.0.0.1", "[::1]"]);

export function resolveRealDataApiBaseUrl(value: string | undefined): string {
  const configured = value?.trim();
  if (!configured) {
    throw new RealDataConfigurationError(
      "SUMMONSTATS_API_BASE_URL is required before the real data provider can be used.",
    );
  }

  let url: URL;
  try {
    url = new URL(configured);
  } catch {
    throw new RealDataConfigurationError(
      "SUMMONSTATS_API_BASE_URL must be an absolute URL.",
    );
  }

  const isLocalHttp = url.protocol === "http:" && localHosts.has(url.hostname);
  if (url.protocol !== "https:" && !isLocalHttp) {
    throw new RealDataConfigurationError(
      "SUMMONSTATS_API_BASE_URL must use HTTPS outside local development.",
    );
  }

  if (
    url.username ||
    url.password ||
    url.search ||
    url.hash ||
    url.pathname !== "/"
  ) {
    throw new RealDataConfigurationError(
      "SUMMONSTATS_API_BASE_URL must not include credentials, query, fragment, or a path.",
    );
  }

  return url.origin;
}
