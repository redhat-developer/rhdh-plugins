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
import { createBackend } from '@backstage/backend-defaults';
import { mockServices } from '@backstage/backend-test-utils';

import { mockCatalogServiceFactory } from './mockCatalog';

// The standalone dev backend uses fixtures by default. Export
// SECURITY_REMEDIATION_MOCK_TPA=false with a TPA URL to exercise a real source.
if (process.env.SECURITY_REMEDIATION_MOCK_TPA === undefined) {
  process.env.SECURITY_REMEDIATION_MOCK_TPA = 'true';
}

const backend = createBackend();

backend.add(mockServices.auth.factory());
backend.add(mockServices.httpAuth.factory());
backend.add(
  mockServices.rootConfig.factory({
    data: {
      backend: {
        listen: { port: Number(process.env.PORT ?? 7007) },
        cors: {
          origin: ['http://localhost:3000', 'http://localhost:3010'],
          credentials: true,
        },
      },
      'security-remediation': {
        tpa: {
          baseUrl:
            process.env.SECURITY_REMEDIATION_TPA_URL ?? 'http://localhost:8080',
          uiBaseUrl:
            process.env.SECURITY_REMEDIATION_TPA_UI_URL ??
            'http://localhost:8080',
          timeoutMs: 10000,
        },
        integrations: {
          lightwell: {
            baseUrl: 'https://console.redhat.com/api/lightwell/v0.1',
            token: process.env.SECURITY_REMEDIATION_TOKEN ?? '',
          },
        },
      },
    },
  }),
);

backend.add(mockCatalogServiceFactory);
backend.add(import('../src'));

backend.start();
