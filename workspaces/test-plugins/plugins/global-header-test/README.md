# @red-hat-developer-hub/backstage-plugin-global-header-test

A plugin to test global-header contributions against the app-defaults stack
([docs](https://github.com/redhat-developer/rhdh-plugins/tree/main/workspaces/app-defaults/plugins/app-defaults#global-header),
[app-react migration notes](https://github.com/redhat-developer/rhdh-plugins/blob/main/workspaces/app-defaults/plugins/app-react/README.md#migrating-from-red-hat-developer-hubbackstage-plugin-global-header)).

The standalone `@red-hat-developer-hub/backstage-plugin-global-header` package is
discontinued; header APIs now live in `app-react` / `app-defaults`.

It exposes multiple test components like `TestHeader` and `TestButton`. See bundled `app-config.dynamic.yaml`.

It includes a dynamic plugin build so that we can test it directly from npm. This 'feature' might be removed as soon as we have container images for all plugins!
