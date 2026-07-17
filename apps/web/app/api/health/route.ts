import { DATA_MODE } from "@/lib/data-mode";

export function GET() {
  return Response.json({
    status: "ok",
    service: "summonstats-web",
    dataMode: DATA_MODE,
  });
}
