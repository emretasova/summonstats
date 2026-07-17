import type { NextRequest } from "next/server";

import {
  expiredSessionCookie,
  isAllowedAccountMutationOrigin,
  readAccountBffConfig,
  resolveAccountUpstreamPath,
  selectForwardableSessionCookie,
} from "@/lib/account-bff";

const noStoreHeaders = {
  "Cache-Control": "no-store",
  "X-Content-Type-Options": "nosniff",
};

function errorResponse(status: number, code: string, messageKey: string) {
  return Response.json(
    { code, messageKey },
    { status, headers: noStoreHeaders },
  );
}

type RouteContext = { params: Promise<{ path?: string[] }> };

async function proxyAccountRequest(
  method: "GET" | "PATCH" | "POST" | "PUT" | "DELETE",
  request: NextRequest,
  context: RouteContext,
) {
  let config: ReturnType<typeof readAccountBffConfig>;
  try {
    config = readAccountBffConfig();
  } catch {
    return errorResponse(
      503,
      "account_unavailable",
      "errors.accountUnavailable",
    );
  }
  if (config.mode === "disabled") {
    return errorResponse(
      503,
      "account_unavailable",
      "errors.accountUnavailable",
    );
  }

  const { path = [] } = await context.params;
  const upstreamPath = resolveAccountUpstreamPath(method, path);
  if (!upstreamPath) {
    return errorResponse(404, "route_not_found", "errors.routeNotFound");
  }

  if (
    !isAllowedAccountMutationOrigin(
      method,
      request.headers.get("origin"),
      request.headers.get("sec-fetch-site"),
      config.webOrigin,
    )
  ) {
    return errorResponse(
      403,
      "account_mutation_forbidden",
      "errors.accountMutationForbidden",
    );
  }

  const sessionCookie = selectForwardableSessionCookie(
    request.headers.get("cookie"),
  );
  if (!sessionCookie) {
    return errorResponse(
      401,
      "authentication_required",
      "errors.authenticationRequired",
    );
  }

  const headers = new Headers({
    Accept: upstreamPath.endsWith("/export")
      ? "application/gzip"
      : "application/json",
    Cookie: sessionCookie,
    Origin: config.webOrigin,
  });
  let body: string | undefined;
  if (method === "PATCH" || method === "POST" || method === "PUT") {
    const contentType = request.headers.get("content-type") ?? "";
    if (!contentType.toLowerCase().startsWith("application/json")) {
      return errorResponse(
        415,
        "unsupported_media_type",
        "errors.unsupportedMediaType",
      );
    }
    const declaredLength = Number(request.headers.get("content-length") ?? 0);
    if (Number.isFinite(declaredLength) && declaredLength > 16_384) {
      return errorResponse(413, "request_too_large", "errors.requestTooLarge");
    }
    body = await request.text();
    if (new TextEncoder().encode(body).byteLength > 16_384) {
      return errorResponse(413, "request_too_large", "errors.requestTooLarge");
    }
    headers.set("Content-Type", "application/json");
  }

  if (upstreamPath === "/v1/account/privacy-requests") {
    const idempotencyKey = request.headers.get("idempotency-key") ?? "";
    if (!/^[A-Za-z0-9._~-]{16,128}$/.test(idempotencyKey)) {
      return errorResponse(
        400,
        "idempotency_key_required",
        "errors.idempotencyKeyRequired",
      );
    }
    headers.set("Idempotency-Key", idempotencyKey);
  }

  try {
    const upstream = await fetch(`${config.apiBaseUrl}${upstreamPath}`, {
      method,
      headers,
      body,
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(10_000),
    });
    const responseHeaders = new Headers(noStoreHeaders);
    const contentType = upstream.headers.get("content-type");
    const retryAfter = upstream.headers.get("retry-after");
    const contentDisposition = upstream.headers.get("content-disposition");
    const exportExpiresAt = upstream.headers.get("x-export-expires-at");
    if (contentType) responseHeaders.set("Content-Type", contentType);
    if (retryAfter) responseHeaders.set("Retry-After", retryAfter);
    if (contentDisposition) {
      responseHeaders.set("Content-Disposition", contentDisposition);
    }
    if (exportExpiresAt) {
      responseHeaders.set("X-Export-Expires-At", exportExpiresAt);
    }
    if (upstream.ok && upstreamPath === "/v1/account/logout") {
      const expiredCookie = expiredSessionCookie(sessionCookie);
      if (expiredCookie) responseHeaders.append("Set-Cookie", expiredCookie);
    }
    return new Response(upstream.body, {
      status: upstream.status,
      statusText: upstream.statusText,
      headers: responseHeaders,
    });
  } catch {
    return errorResponse(
      502,
      "account_upstream_unavailable",
      "errors.accountUpstreamUnavailable",
    );
  }
}

export function GET(request: NextRequest, context: RouteContext) {
  return proxyAccountRequest("GET", request, context);
}

export function PATCH(request: NextRequest, context: RouteContext) {
  return proxyAccountRequest("PATCH", request, context);
}

export function POST(request: NextRequest, context: RouteContext) {
  return proxyAccountRequest("POST", request, context);
}

export function PUT(request: NextRequest, context: RouteContext) {
  return proxyAccountRequest("PUT", request, context);
}

export function DELETE(request: NextRequest, context: RouteContext) {
  return proxyAccountRequest("DELETE", request, context);
}
