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

import {
  ApiBlueprint,
  createApiFactory,
  createApiRef,
  discoveryApiRef,
  fetchApiRef,
} from '@backstage/frontend-plugin-api';
import { SecurityRemediationClient } from '@red-hat-developer-hub/backstage-plugin-security-remediation-common';

/**
 * API ref for the Security remediation browser client.
 *
 * @public
 */
export const securityRemediationApiRef =
  createApiRef<SecurityRemediationClient>({
    id: 'plugin.security-remediation.client',
  });

/**
 * API extension that wires the client to discovery and fetch.
 *
 * @public
 */
export const securityRemediationApi = ApiBlueprint.make({
  params: defineParams =>
    defineParams(
      createApiFactory({
        api: securityRemediationApiRef,
        deps: {
          discoveryApi: discoveryApiRef,
          fetchApi: fetchApiRef,
        },
        factory: ({ discoveryApi, fetchApi }) =>
          new SecurityRemediationClient({ discoveryApi, fetchApi }),
      }),
    ),
});
