import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      "@next/next/no-img-element": "off",
      "@typescript-eslint/no-unused-vars": ["warn", { args: "none", caughtErrors: "none" }],
    },
  },
  globalIgnores([
    ".next/**",
    ".next-staging/**",
    "out/**",
    "build/**",
    "coverage/**",
    "next-env.d.ts",
    "*.js",
  ]),
]);

export default eslintConfig;
