const base = require('../../.eslintrc.cjs');

module.exports = {
  ...base,
  overrides: [
    ...base.overrides,
    {
      // The CLI enables this rule and uses these allowances for the generated dev app.
      files: [
        'packages/app/src/App.tsx',
        'packages/app/src/apis.ts',
        'packages/app/src/components/Root/Root.tsx',
        'packages/app/src/components/search/SearchPage.tsx',
      ],
      rules: {
        '@typescript-eslint/no-deprecated': [
          'off',
          {
            allow: [
              {
                from: 'package',
                package: '@backstage/core-components',
                name: [
                  'AlertDisplay',
                  'CatalogIcon',
                  'Content',
                  'DocsIcon',
                  'Header',
                  'Link',
                  'Page',
                ],
              },
              {
                from: 'package',
                package: '@backstage/frontend-plugin-api',
                name: 'AnyApiFactory',
              },
              'configApiRef',
            ],
          },
        ],
      },
    },
  ],
};
