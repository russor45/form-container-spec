import js from '@eslint/js'
import reactHooks from 'eslint-plugin-react-hooks'
import globals from 'globals'
import tseslint from 'typescript-eslint'

export default tseslint.config(
  // Copied in by the shadcn CLI and owned upstream: the shadcn parts and the FormContainer.
  {
    ignores: [
      'dist/**', 'node_modules/**', 'src/components/ui/**', 'src/components/base/form-container/**',
      '**/__screenshots__/**',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    languageOptions: { globals: { ...globals.browser } },
    plugins: { 'react-hooks': reactHooks },
    rules: {
      'no-undef': 'off',
      // The application uses the copied component; it never reaches into the reference.
      'no-restricted-imports': ['error', { patterns: ['**/reference-implementations/**'] }],
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'error',
    },
  },
)
