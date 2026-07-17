import { getEmailAuthRuntime } from "@/lib/auth-runtime";
import type { NextRequest } from "next/server";

function unavailable() {
  return Response.json(
    {
      code: "auth_unavailable",
      messageKey: "errors.authUnavailable",
    },
    {
      status: 503,
      headers: { "Cache-Control": "no-store" },
    },
  );
}

async function dispatch(method: "GET" | "POST", request: NextRequest) {
  try {
    const runtime = getEmailAuthRuntime();
    if (!runtime) return unavailable();
    const response = await runtime.handlers[method](request);
    const headers = new Headers(response.headers);
    headers.set("Cache-Control", "no-store");
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
  } catch {
    return unavailable();
  }
}

export function GET(request: NextRequest) {
  return dispatch("GET", request);
}

export function POST(request: NextRequest) {
  return dispatch("POST", request);
}
