import tseslint from "typescript-eslint";

export default tseslint.config(...tseslint.configs.recommended, {
  files: ["src/**/*.ts", "drizzle.config.ts"],
  rules: { "no-console": "error" },
});
