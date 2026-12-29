import js from '@eslint/js'
import stylistic from '@stylistic/eslint-plugin'
import reactHooks from 'eslint-plugin-react-hooks'
import tseslint from 'typescript-eslint'

export default tseslint.config(
  { ignores: ['**/node_modules/**', '**/coverage/**', 'private/**', '**/.next/**', '**/next-env.d.ts', '**/test-results/**', 'frontend/public/ocr/**', 'backend/src/database.types.ts'] },
  js.configs.recommended,
  tseslint.configs.strict,
  reactHooks.configs.flat.recommended,
  stylistic.configs.customize({ indent: 2, semi: false, quotes: 'single', braceStyle: '1tbs' }),
  {
    rules: {
      // Long lists read better in groups than one entry per line.
      '@stylistic/list-style': 'off',
    },
  },
  {
    files: ['scripts/**/*.{js,mjs}'],
    languageOptions: { globals: { console: 'readonly', process: 'readonly', URL: 'readonly' } },
  },
)
