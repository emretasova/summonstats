import { readAuthRuntimeConfig } from "@/lib/auth-config";
import { riotOwnershipCapability } from "@/lib/rso-gate";

export function GET() {
  let emailAuth: "disabled" | "ready" | "misconfigured";
  try {
    emailAuth = readAuthRuntimeConfig().mode === "email" ? "ready" : "disabled";
  } catch {
    emailAuth = "misconfigured";
  }

  return Response.json(
    {
      emailAuth,
      riotOwnership: riotOwnershipCapability.state,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
