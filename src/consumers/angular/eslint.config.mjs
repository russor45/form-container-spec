import js from '@eslint/js'
import globals from 'globals'
import tseslint from 'typescript-eslint'

export default tseslint.config(
  // Copied in by `pnpm component:sync` and owned by the reference.
  { ignores: ['dist/**', 'node_modules/**', '.angular/**', 'src/components/base/form-container/**', '**/__screenshots__/**'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    languageOptions: { globals: { ...globals.browser } },
    rules: {
      'no-undef': 'off',
      // The application uses the copied component; it never reaches into the reference.
      'no-restricted-imports': ['error', { patterns: ['**/reference-implementations/**'] }],
    },
  },
)
