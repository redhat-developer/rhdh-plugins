/*
 * Copyright Red Hat, Inc.
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */
import { createApp } from '@backstage/frontend-defaults';
import catalogPlugin from '@backstage/plugin-catalog/alpha';
import { appAuthModule } from '@red-hat-developer-hub/backstage-plugin-app-auth';
import appDefaultsFeatureLoader from '@red-hat-developer-hub/backstage-plugin-app-defaults';
import { appIntegrationsModule } from '@red-hat-developer-hub/backstage-plugin-app-integrations';
import {
  homepagePlugin,
  homepageTranslationsModule,
} from '@red-hat-developer-hub/backstage-plugin-homepage';
import securityRemediationPlugin from '@red-hat-developer-hub/backstage-plugin-security-remediation';

/**
 * RHDH demo app.
 *
 * `appDefaultsFeatureLoader` brings the RHDH sidebar, global header, theme and
 * common icons; `appAuthModule` provides the multi-provider sign-in page
 * (`signInPage` in app-config) and `appIntegrationsModule` the SCM integrations.
 */
export default createApp({
  features: [
    appDefaultsFeatureLoader,
    appAuthModule,
    appIntegrationsModule,
    homepagePlugin,
    homepageTranslationsModule,
    catalogPlugin,
    securityRemediationPlugin,
  ],
});
