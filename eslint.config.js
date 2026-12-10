import { buildConfig } from 'eslint-config-spartan';
import {
  jsDoc,
  mdx,
  namingConvention,
  prettier,
  promise,
  regExp,
  typeEnabled,
  unicorn,
  vitest,
} from 'eslint-config-spartan/mixins';
import { files } from 'eslint-config-spartan/utils';

export default buildConfig(
  typeEnabled({ parserOptions: { tsconfigRootDir: import.meta.dirname, projectService: true } }),
  namingConvention,
  promise,
  regExp,
  unicorn,
  jsDoc,
  vitest,
  mdx,
  {
    // Conflicts with `jsdoc/require-asterisk-prefix` from the `jsDoc` mixin; keep conventional JSDoc asterisks
    name: 'root/jsdoc-asterisks',
    files: [files.jsTs],
    rules: {
      'unicorn/no-asterisk-prefix-in-documentation-comments': 'off',
    },
  },
  {
    name: 'root/scripts',
    files: [`scripts/${files.jsTsNoX}`],
    rules: {
      '@typescript-eslint/no-magic-numbers': 'off',
      'security/detect-non-literal-fs-filename': 'off',
    },
  },
  {
    name: 'root/import-x-order',
    files: [files.jsTs],
    rules: {
      'import-x/order': [
        'error',
        { alphabetize: { order: 'asc', caseInsensitive: true }, 'newlines-between': 'never' },
      ],
    },
  },
  prettier,
  {
    name: 'root/global-ignores',
    ignores: ['coverage/', 'reports/', '.vscode/', 'dist/', '.temp/'],
  },
);
