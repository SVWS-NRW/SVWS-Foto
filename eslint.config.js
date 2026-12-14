import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import pluginVue from 'eslint-plugin-vue';
import prettier from 'eslint-config-prettier';
import globals from 'globals';

export default tseslint.config(
  {
    ignores: [
      'dist/**',
      'release/**',
      'coverage/**',
      // Statische Assets (u. a. die vorkompilierte MediaPipe-WASM-Runtime) werden nicht gelintet.
      'public/**',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  ...pluginVue.configs['flat/recommended'],
  {
    languageOptions: {
      globals: { ...globals.browser, ...globals.node },
    },
  },
  {
    files: ['**/*.vue'],
    languageOptions: {
      parserOptions: { parser: tseslint.parser },
    },
  },
  {
    // Leitplanken für Typsicherheit sowie Datei- und Funktionsgröße (siehe docs/adr/0004).
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/explicit-function-return-type': 'error',
      '@typescript-eslint/consistent-type-imports': 'error',
      'max-lines': ['error', 200],
      'max-lines-per-function': ['error', 40],
      complexity: ['error', 10],
      'max-depth': ['error', 3],
      'vue/attributes-order': 'error',
      'vue/multi-word-component-names': 'off',
    },
  },
  {
    // Tests dürfen länger sein als 200 Zeilen und beschreiben Fälle in Blöcken.
    // Rückgabetypen entfallen bei den lokalen Hilfsfunktionen und Mock-Fabriken:
    // Dort ist der Typ des Fakes (Mock, Wrapper, Store-Auswahl) selbst der Inhalt,
    // eine Wiederholung als Schnittstelle brächte keine Information.
    files: ['**/*.spec.ts', 'scripts/**/*.spec.mjs', 'electron/**/*.spec.mjs'],
    rules: {
      'max-lines': 'off',
      'max-lines-per-function': 'off',
      '@typescript-eslint/explicit-function-return-type': 'off',
    },
  },
  {
    // Node-Skripte (`.mjs`) sind untypisiert; Rückgabetypen ließen sich dort nur per JSDoc angeben.
    files: ['scripts/**/*.mjs', 'dev/**/*.mjs', 'electron/**/*.mjs'],
    rules: { '@typescript-eslint/explicit-function-return-type': 'off' },
  },
  {
    // Electron-Hülle: CommonJS, läuft in Node.
    files: ['electron/**/*.cjs'],
    languageOptions: { sourceType: 'commonjs', globals: globals.node },
    rules: {
      '@typescript-eslint/no-require-imports': 'off',
      '@typescript-eslint/explicit-function-return-type': 'off',
    },
  },
  prettier
);
