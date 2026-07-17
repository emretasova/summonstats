const maximumArtifactBytes = 50_000_000;

export interface PrivateObjectStore {
  put(objectKey: string, body: Buffer): Promise<void>;
  get(objectKey: string): Promise<Buffer>;
  delete(objectKey: string): Promise<void>;
}

export interface SupabasePrivateObjectStoreConfig {
  baseUrl: string;
  bucket: string;
  serviceRoleKey: string;
}

export class AccountExportStorageError extends Error {
  constructor(readonly operation: "put" | "get" | "delete") {
    super("Private account export storage operation failed.");
    this.name = "AccountExportStorageError";
  }
}

export function assertPrivateObjectKey(objectKey: string) {
  if (
    !/^[A-Za-z0-9][A-Za-z0-9/_.-]{0,511}$/.test(objectKey) ||
    objectKey.includes("..") ||
    objectKey.includes("//")
  ) {
    throw new Error("Private object key is invalid.");
  }
}

export function parseSupabasePrivateObjectStoreConfig(
  input: {
    baseUrl?: string;
    bucket?: string;
    serviceRoleKey?: string;
  },
  environment = process.env.NODE_ENV ?? "development",
): SupabasePrivateObjectStoreConfig {
  let url: URL;
  try {
    url = new URL(input.baseUrl ?? "");
  } catch {
    throw new Error("ACCOUNT_EXPORT_STORAGE_URL must be an absolute URL.");
  }
  const local = new Set(["127.0.0.1", "::1", "localhost"]).has(url.hostname);
  if (url.protocol !== "https:" && !(local && url.protocol === "http:")) {
    throw new Error("Account export storage must use HTTPS outside localhost.");
  }
  if (
    url.username ||
    url.password ||
    url.pathname !== "/" ||
    url.search ||
    url.hash
  ) {
    throw new Error("ACCOUNT_EXPORT_STORAGE_URL must be a clean origin.");
  }
  if (environment === "production" && local) {
    throw new Error("Production account export storage cannot use localhost.");
  }
  if (!input.bucket || !/^[a-z0-9][a-z0-9_-]{2,62}$/.test(input.bucket)) {
    throw new Error("ACCOUNT_EXPORT_STORAGE_BUCKET is invalid.");
  }
  if (!input.serviceRoleKey || input.serviceRoleKey.length < 20) {
    throw new Error("ACCOUNT_EXPORT_STORAGE_SERVICE_KEY is required.");
  }
  return {
    baseUrl: url.origin,
    bucket: input.bucket,
    serviceRoleKey: input.serviceRoleKey,
  };
}

function encodedObjectPath(
  config: SupabasePrivateObjectStoreConfig,
  key: string,
) {
  assertPrivateObjectKey(key);
  return `${config.baseUrl}/storage/v1/object/${encodeURIComponent(config.bucket)}/${key
    .split("/")
    .map(encodeURIComponent)
    .join("/")}`;
}

export function createSupabasePrivateObjectStore(
  config: SupabasePrivateObjectStoreConfig,
  fetcher: typeof fetch = fetch,
): PrivateObjectStore {
  const headers = {
    apikey: config.serviceRoleKey,
    authorization: `Bearer ${config.serviceRoleKey}`,
  };
  return {
    async put(objectKey, body) {
      if (body.length < 1 || body.length > maximumArtifactBytes) {
        throw new Error("Private account export object size is invalid.");
      }
      let response: Response;
      try {
        response = await fetcher(encodedObjectPath(config, objectKey), {
          method: "POST",
          headers: {
            ...headers,
            "content-type": "application/octet-stream",
            "x-upsert": "true",
          },
          body: body.buffer.slice(
            body.byteOffset,
            body.byteOffset + body.byteLength,
          ) as ArrayBuffer,
        });
      } catch {
        throw new AccountExportStorageError("put");
      }
      if (!response.ok) throw new AccountExportStorageError("put");
    },

    async get(objectKey) {
      let response: Response;
      try {
        response = await fetcher(encodedObjectPath(config, objectKey), {
          method: "GET",
          headers,
        });
      } catch {
        throw new AccountExportStorageError("get");
      }
      const declaredLength = Number(response.headers.get("content-length"));
      if (
        !response.ok ||
        (Number.isFinite(declaredLength) &&
          (declaredLength < 1 || declaredLength > maximumArtifactBytes))
      ) {
        throw new AccountExportStorageError("get");
      }
      const body = Buffer.from(await response.arrayBuffer());
      if (body.length < 1 || body.length > maximumArtifactBytes) {
        throw new AccountExportStorageError("get");
      }
      return body;
    },

    async delete(objectKey) {
      let response: Response;
      try {
        response = await fetcher(encodedObjectPath(config, objectKey), {
          method: "DELETE",
          headers,
        });
      } catch {
        throw new AccountExportStorageError("delete");
      }
      if (!response.ok && response.status !== 404) {
        throw new AccountExportStorageError("delete");
      }
    },
  };
}
