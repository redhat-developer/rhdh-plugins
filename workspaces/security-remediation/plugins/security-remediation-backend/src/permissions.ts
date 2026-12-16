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

import { createPermission } from '@backstage/plugin-permission-common';

/**
 * Read SBOM data: the SBOM list, an entity binding, a summary and the
 * coverage report.
 *
 * @public
 */
export const securityRemediationSbomReadPermission = createPermission({
  name: 'security-remediation.sbom.read',
  attributes: { action: 'read' },
});

/**
 * Upload an SBOM document. The backend uses its own TPA service account for
 * the upload, so this permission is what decides whether a user may ask for it.
 *
 * @public
 */
export const securityRemediationSbomUploadPermission = createPermission({
  name: 'security-remediation.sbom.upload',
  attributes: { action: 'create' },
});
