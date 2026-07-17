const configuredMode = process.env.NEXT_PUBLIC_DATA_MODE ?? "demo";

if (configuredMode !== "demo") {
  throw new Error(
    `Unsupported data mode "${configuredMode}". Real Riot data mode is not implemented, and demo fixtures must never act as its fallback.`,
  );
}

export const DATA_MODE = "demo" as const;
