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
import { InputError } from '@backstage/errors';
import { z as zod, ZodTypeAny } from 'zod/v3';
import { unexpectedResponseError } from './rbacRequest';

/*
 * Schemas for the RBAC backend REST contract, as exposed by
 * `@backstage-community/plugin-rbac-backend` (types from
 * `@backstage-community/plugin-rbac-common`). Each builder takes the zod
 * instance so it can be used both for action schemas and for validating
 * backend responses. Unknown backend fields are stripped.
 */

type Zod = typeof zod;

/** Role entity reference in the full `role:<namespace>/<name>` form. */
export const ROLE_ENTITY_REF_PATTERN = /^role:([^:/]+)\/([^:/]+)$/;

/**
 * User or group entity reference in the full `<kind>:<namespace>/<name>` form,
 * used for role members and role owners.
 */
export const USER_OR_GROUP_REF_PATTERN = /^(user|group):[^:/]+\/[^:/]+$/;

export const roleEntityRefSchema = (z: Zod) =>
  z
    .string()
    .regex(
      ROLE_ENTITY_REF_PATTERN,
      'Must be a full role entity reference such as role:default/my-role',
    )
    .describe(
      'Full role entity reference in the form role:<namespace>/<name>, e.g. role:default/admin.',
    );

export function parseRoleEntityRef(roleEntityRef: string): {
  kind: string;
  namespace: string;
  name: string;
} {
  const match = ROLE_ENTITY_REF_PATTERN.exec(roleEntityRef);
  if (!match) {
    throw new InputError(`Invalid role entity reference '${roleEntityRef}'`);
  }
  return { kind: 'role', namespace: match[1], name: match[2] };
}

// The RBAC backend stores role metadata in nullable columns and returns
// `null` for unset values, e.g. `owner` for migrated roles, so every metadata
// field accepts `null` as well as being omitted.
export const roleMetadataSchema = (z: Zod) =>
  z
    .object({
      description: z.string().nullish(),
      source: z
        .string()
        .nullish()
        .describe(
          'Where the role is managed, e.g. rest, csv-file, configuration or legacy.',
        ),
      author: z.string().nullish(),
      modifiedBy: z.string().nullish(),
      owner: z.string().nullish(),
      createdAt: z.string().nullish(),
      lastModified: z.string().nullish(),
      isDefault: z
        .boolean()
        .nullish()
        .describe('Whether this is the default role applied to all users.'),
    })
    .describe(
      'Role metadata returned by the RBAC backend, where available. Unset values may be null.',
    );

export const roleSchema = (z: Zod) =>
  z.object({
    name: z
      .string()
      .describe('Role entity reference, e.g. role:default/admin.'),
    memberReferences: z
      .array(z.string())
      .describe('User and group entity references that are members.'),
    metadata: roleMetadataSchema(z).optional(),
  });

/**
 * Role members for the role write operations. Mirrors the RBAC backend's role
 * validation: at least one member, each a full entity reference. The backend
 * also accepts role references as members, but does not support role
 * inheritance, so only user and group references are accepted here.
 */
export const memberReferencesSchema = (z: Zod) =>
  z
    .array(
      z
        .string()
        .regex(
          USER_OR_GROUP_REF_PATTERN,
          'Must be a full user or group entity reference such as user:default/alice',
        ),
    )
    .min(1)
    .describe(
      'Full user or group entity references, e.g. user:default/alice or group:default/dev-team.',
    );

/**
 * Role metadata accepted by the role write operations. The backend sets the
 * source, author and timestamps itself, so only these fields are accepted.
 */
export const roleWriteMetadataSchema = (z: Zod) =>
  z
    .object({
      description: z.string().optional().describe('Role description.'),
      owner: z
        .string()
        .regex(
          USER_OR_GROUP_REF_PATTERN,
          'Must be a full user or group entity reference such as group:default/platform',
        )
        .optional()
        .describe('User or group entity reference that owns the role.'),
    })
    .describe('Role metadata.');

/**
 * Acknowledgement for a role write. The RBAC backend returns no content for
 * role writes, so the action reports the target role and the backend status.
 */
export const roleWriteAcknowledgementSchema = (z: Zod) =>
  z
    .object({
      roleEntityRef: z
        .string()
        .describe('Role entity reference of the written role.'),
      status: z.number().describe('HTTP status returned by the RBAC backend.'),
    })
    .describe('Acknowledgement of the role write.');

export const rolePermissionSchema = (z: Zod) =>
  z.object({
    entityReference: z
      .string()
      .describe('Role entity reference the rule is assigned to.'),
    permission: z
      .string()
      .describe('Permission name or resource type, e.g. catalog-entity.'),
    policy: z.string().describe('Permission action, e.g. read or update.'),
    effect: z.string().describe('allow or deny.'),
    metadata: z
      .object({ source: z.string().optional() })
      .optional()
      .describe('Source of the role that owns the rule.'),
  });

const permissionActionSchema = (z: Zod) =>
  z.enum(['create', 'read', 'update', 'delete', 'use']);

/**
 * Permission rule accepted by the RBAC permission-rule write operations. The
 * role is given separately, as the request path or `entityReference`.
 */
export const permissionRuleSchema = (z: Zod) =>
  z.object({
    permission: z
      .string()
      .min(1)
      .describe(
        'Permission name or resource type, e.g. catalog-entity or catalog.entity.create (see list-permissions).',
      ),
    policy: permissionActionSchema(z).describe('Permission action.'),
    effect: z.enum(['allow', 'deny']),
  });

/** Conditional policy identifier, as returned by get-role. */
export const conditionalPolicyIdSchema = (z: Zod) =>
  z
    .number()
    .int()
    .positive()
    .describe('Conditional policy identifier, as returned by get-role.');

const conditionalPolicyPermissionSchema = (z: Zod) =>
  z.union([
    permissionActionSchema(z),
    z.object({ name: z.string().min(1), action: permissionActionSchema(z) }),
  ]);

export const conditionalPolicySchema = (z: Zod) =>
  z.object({
    id: conditionalPolicyIdSchema(z),
    roleEntityRef: z.string(),
    result: z.literal('CONDITIONAL'),
    pluginId: z.string(),
    resourceType: z.string(),
    permissionMapping: z
      .array(conditionalPolicyPermissionSchema(z))
      .describe(
        'Permission actions or named permissions the policy applies to.',
      ),
    conditions: z
      .record(z.unknown())
      .describe(
        'Permission criteria: a rule condition or an allOf/anyOf/not combination of conditions.',
      ),
  });

/**
 * Permission criteria of a conditional policy, following the
 * `PermissionCriteria` structure of `@backstage/plugin-permission-common`: a
 * rule condition, or an `allOf`, `anyOf` or `not` combination of criteria.
 * Only the structure is checked; rule names and parameters are left to the
 * RBAC backend.
 */
const permissionCriteriaSchema = (z: Zod) => {
  const criteria: ZodTypeAny = z.lazy(() =>
    z.union([
      z
        .object({
          rule: z.string().min(1),
          resourceType: z.string().min(1),
          params: z.record(z.unknown()).optional(),
        })
        .strict(),
      z.object({ allOf: z.array(criteria).min(1) }).strict(),
      z.object({ anyOf: z.array(criteria).min(1) }).strict(),
      z.object({ not: criteria }).strict(),
    ]),
  );
  return criteria;
};

/**
 * Conditional policy accepted by the RBAC conditional-policy write
 * operations. The action sends `result: CONDITIONAL` itself, and the policy
 * ID is given separately for updates.
 */
export const conditionalPolicyWriteSchema = (z: Zod) =>
  z.object({
    roleEntityRef: roleEntityRefSchema(z).describe(
      'Full entity reference of the role the policy applies to, e.g. role:default/developers.',
    ),
    pluginId: z
      .string()
      .min(1)
      .describe(
        'Plugin that provides the resource type and rules, e.g. catalog (see list-condition-rules).',
      ),
    resourceType: z
      .string()
      .min(1)
      .describe('Resource type of the policy, e.g. catalog-entity.'),
    permissionMapping: z
      .array(conditionalPolicyPermissionSchema(z))
      .min(1)
      .describe(
        'Permission actions or named { name, action } permissions, in the format the RBAC backend accepts.',
      ),
    // Kept as an open object in the published JSON schema, which has no
    // recursive references, and checked against the criteria structure here.
    conditions: z
      .record(z.unknown())
      .superRefine((value, ctx) => {
        if (!permissionCriteriaSchema(z).safeParse(value).success) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message:
              'Must be a condition { rule, resourceType, params? } or an object with only allOf (non-empty array), anyOf (non-empty array) or not, nested to any depth.',
          });
        }
      })
      .describe(
        'Permission criteria: a condition { rule, resourceType, params? } using a rule from list-condition-rules, or { allOf: [...] }, { anyOf: [...] } or { not: ... } combining criteria.',
      ),
  });

export const conditionalPolicyTargetSchema = (z: Zod) =>
  z.object({
    id: conditionalPolicyIdSchema(z).optional(),
    selector: z
      .object({
        roleEntityRef: roleEntityRefSchema(z),
        pluginId: z.string().min(1),
        resourceType: z.string().min(1),
        action: permissionActionSchema(z).describe(
          'One permission action covered by the existing policy.',
        ),
        permissionName: z
          .string()
          .min(1)
          .optional()
          .describe('Exact permission name when selecting a named mapping.'),
      })
      .strict()
      .describe(
        'Find an existing policy by role, plugin, resource type, and permission action. Provide either id or selector.',
      )
      .optional(),
  });

export type ConditionalPolicyTarget = zod.infer<
  ReturnType<typeof conditionalPolicyTargetSchema>
>;

export const pluginPermissionsSchema = (z: Zod) =>
  z.object({
    pluginId: z.string(),
    policies: z.array(
      z.object({
        name: z.string().describe('Permission name.'),
        policy: z.string().describe('Permission action, e.g. read.'),
        resourceType: z
          .string()
          .optional()
          .describe('Resource type, present for resource permissions.'),
      }),
    ),
  });

export const pluginConditionRulesSchema = (z: Zod) =>
  z.object({
    pluginId: z.string(),
    rules: z.array(
      z.object({
        name: z.string(),
        description: z.string(),
        resourceType: z.string(),
        paramsSchema: z
          .record(z.unknown())
          .optional()
          .describe('JSON schema of the rule parameters.'),
      }),
    ),
  });

/**
 * Validates a backend response body against the expected contract. Responses
 * that do not match are reported as backend failures rather than as empty or
 * partial results. For mutations, pass the request method so that the error
 * states that the change may already have taken effect.
 */
export function parseBackendResponse<T extends ZodTypeAny>(
  build: (z: Zod) => T,
  body: unknown,
  method: string = 'GET',
): zod.infer<T> {
  const result = build(zod).safeParse(body);
  if (!result.success) {
    throw unexpectedResponseError(method);
  }
  return result.data;
}
