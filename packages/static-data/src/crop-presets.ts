export type CropPresetId =
  "hero-left" | "hero-right" | "center" | "versus-left" | "versus-right";

export const cropPresets: Readonly<Record<CropPresetId, string>> = {
  "hero-left": "30% 50%",
  "hero-right": "70% 50%",
  center: "50% 50%",
  "versus-left": "35% 45%",
  "versus-right": "65% 45%",
};
