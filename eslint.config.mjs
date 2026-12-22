import { defineConfig, globalIgnores } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';
import prettier from 'eslint-config-prettier/flat';

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // 포맷 관련 규칙은 Prettier 에 맡긴다 (반드시 마지막에 둔다)
  prettier,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    '.next/**',
    'out/**',
    'build/**',
    'next-env.d.ts',
    // 빌드/테스트 산출물
    '.next-e2e/**',
    'coverage/**',
    'test-results/**',
    'playwright-report/**',
    'blob-report/**',
  ]),
]);

export default eslintConfig;
