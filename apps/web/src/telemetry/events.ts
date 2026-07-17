import type { UiDataMode } from "@summonstats/static-data";
import type { SurfaceStateKind } from "@summonstats/ui";

export type TelemetryEvent =
  | {
      name: "public_search_submitted";
      properties: { platform: string; dataMode: UiDataMode };
    }
  | {
      name: "refresh_state_viewed";
      properties: { state: SurfaceStateKind; dataMode: UiDataMode };
    }
  | {
      name: "analytics_surface_viewed";
      properties: {
        surface:
          | "home"
          | "player"
          | "matches"
          | "match"
          | "champion"
          | "matchup"
          | "specialists"
          | "methodology"
          | "legal"
          | "account";
        locale: "en" | "tr";
        dataMode: UiDataMode;
      };
    };

export interface TelemetryAdapter {
  capture(event: TelemetryEvent): void;
}

export const noopTelemetry: TelemetryAdapter = {
  capture() {},
};

export function createTelemetry(adapter?: TelemetryAdapter): TelemetryAdapter {
  return adapter ?? noopTelemetry;
}
