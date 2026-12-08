import js from '@eslint/js'
import pluginVue from 'eslint-plugin-vue'
import globals from 'globals'
import tseslint from 'typescript-eslint'

export default tseslint.config(
  // shadcn components follow their own upstream formatting (.roo/rules/coding-standards.md).
  { ignores: ['dist/**', 'node_modules/**', 'src/components/ui/button/**', '**/__screenshots__/**'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  ...pluginVue.configs['flat/recommended'],
  {
    languageOptions: {
      globals: { ...globals.browser },
      parserOptions: { parser: tseslint.parser },
    },
    rules: {
      'no-undef': 'off',
      'vue/block-order': ['error', { order: ['template', 'script', 'style'] }],
      'vue/max-attributes-per-line': ['error', { singleline: 3, multiline: 3 }],
      'vue/singleline-html-element-content-newline': 'off',
      'vue/html-self-closing': ['error', { html: { void: 'any', normal: 'always', component: 'always' } }],
    },
  },
  {
    files: ['tests/**', 'playground/**'],
    rules: { 'vue/one-component-per-file': 'off', 'vue/require-default-prop': 'off' },
  },
)
