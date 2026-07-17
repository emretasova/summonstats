export function isDesignLabAvailable(environment: string | undefined): boolean {
  return environment !== "production";
}
