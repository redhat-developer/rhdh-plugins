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

/**
 * Extension predicate for anything that renders SBOM data.
 *
 * The `#read` suffix supplies the permission action: without it the app
 * authorizes with the default action `use`, which no RBAC policy matches, and
 * the extension disappears for everyone including permitted users.
 *
 * The predicate is evaluated per session, so extensions carrying it are not
 * registered at all for users without the permission — no tab, page or widget.
 */
export const sbomReadPredicate = {
  permissions: { $contains: 'security-remediation.sbom.read#read' },
} as const;
