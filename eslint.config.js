// @ts-check
import eslint from '@eslint/js';
import prettier from 'eslint-config-prettier';
import { defineConfig } from 'eslint/config';
import tseslint from 'typescript-eslint';

export default defineConfig(
  // src/generated/ is Prisma's generated client (`npm run db:generate`)
  { ignores: ['dist/', 'coverage/', 'src/generated/'] },
  eslint.configs.recommended,
  // Type-aware rules: catch floating promises, unsafe `any`, misused async, etc.
  tseslint.configs.strictTypeChecked,
  tseslint.configs.stylisticTypeChecked,
  {
    languageOptions: {
      parserOptions: {
        projectService: { allowDefaultProject: ['*.js', 'prisma7.config.ts', 'vitest.config.ts'] },
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },
  // Log through pino (src/logger.ts), not console, so logs are structured.
  // A warning, not an error: it shows in the editor and lint output without
  // failing CI. Where console is intended, mark the line with
  // `// eslint-disable-next-line no-console -- <why>`.
  { rules: { 'no-console': 'warn' } },
  // Config files at the repo root are plain JS, outside tsconfig
  { files: ['*.js'], extends: [tseslint.configs.disableTypeChecked] },
  // Must be last: turns off rules that conflict with Prettier
  prettier,
);
