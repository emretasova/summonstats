export type DesignProfileId = "immersive-esports-v1" | "minimal-analytics-v1";

export type DesignProfile = {
  id: DesignProfileId;
  status: "active" | "preview";
  themeId: string;
  componentRecipeSetId: string;
  layoutRecipeSetId: string;
  motionPresetSetId: string;
  artDirectionId: string;
};
