export function roleForSavedMatchup(
  role: string,
): "TOP" | "JUNGLE" | "MIDDLE" | "BOTTOM" | "UTILITY" | null {
  switch (role.trim().toLowerCase()) {
    case "top":
      return "TOP";
    case "jungle":
      return "JUNGLE";
    case "middle":
    case "mid":
      return "MIDDLE";
    case "bottom":
    case "adc":
      return "BOTTOM";
    case "support":
    case "utility":
      return "UTILITY";
    default:
      return null;
  }
}
