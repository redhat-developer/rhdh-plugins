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
import { actionsRegistryServiceMock } from '@backstage/backend-test-utils/alpha';
import { z } from 'zod/v3';
import { createRbacActions } from '.';
import { createMockServices } from './testUtils';

const READ_ACTIONS = [
  'get-role',
  'list-condition-rules',
  'list-permissions',
  'list-roles',
];

const WRITE_ACTIONS = [
  'create-conditional-policy',
  'create-permissions',
  'create-role',
  'delete-conditional-policy',
  'delete-permissions',
  'delete-role',
  'update-conditional-policy',
  'update-permissions',
  'update-role',
];

const ALL_ACTIONS = [...READ_ACTIONS, ...WRITE_ACTIONS].sort((a, b) =>
  a.localeCompare(b),
);

describe('createRbacActions', () => {
  function setup() {
    const actionsRegistry = actionsRegistryServiceMock();
    const { auth, discovery } = createMockServices();
    createRbacActions({ actionsRegistry, auth, discovery });
    return actionsRegistry;
  }

  it('registers each action once with a unique name', async () => {
    const { actions } = await setup().list();

    const names = actions.map(a => a.name);
    expect(new Set(names).size).toBe(names.length);
    expect([...names].sort((a, b) => a.localeCompare(b))).toEqual(ALL_ACTIONS);
  });

  it('marks the read actions as read-only and non-destructive', async () => {
    const { actions } = await setup().list();

    for (const action of actions.filter(a => READ_ACTIONS.includes(a.name))) {
      expect(action.attributes).toEqual({
        readOnly: true,
        destructive: false,
        idempotent: true,
      });
    }
  });

  it('marks the write actions as non-read-only and not retry-safe', async () => {
    const { actions } = await setup().list();
    const attributes = Object.fromEntries(
      actions
        .filter(a => WRITE_ACTIONS.includes(a.name))
        .map(a => [a.name, a.attributes]),
    );

    // Repeating a role, permission-rule or conditional-policy write fails or
    // can have a different effect, e.g. a repeated create conflicts or adds
    // another policy, and a repeated update can overwrite an intervening
    // change, so none of them is marked idempotent.
    expect(attributes).toEqual({
      'create-role': { readOnly: false, destructive: false, idempotent: false },
      'update-role': { readOnly: false, destructive: true, idempotent: false },
      'delete-role': { readOnly: false, destructive: true, idempotent: false },
      'create-permissions': {
        readOnly: false,
        destructive: false,
        idempotent: false,
      },
      'update-permissions': {
        readOnly: false,
        destructive: true,
        idempotent: false,
      },
      'delete-permissions': {
        readOnly: false,
        destructive: true,
        idempotent: false,
      },
      'create-conditional-policy': {
        readOnly: false,
        destructive: false,
        idempotent: false,
      },
      'update-conditional-policy': {
        readOnly: false,
        destructive: true,
        idempotent: false,
      },
      'delete-conditional-policy': {
        readOnly: false,
        destructive: true,
        idempotent: false,
      },
    });
  });

  it('describes the immediate effect of every write action', async () => {
    const { actions } = await setup().list();

    for (const action of actions.filter(a => WRITE_ACTIONS.includes(a.name))) {
      expect(action.description).toContain('takes effect immediately');
    }
  });

  it('publishes typed input and output schemas and examples', async () => {
    const { actions } = await setup().list();

    for (const action of actions) {
      expect(action.title).toBeTruthy();
      expect(action.description.trim()).toBeTruthy();
      expect(action.schema.input).toMatchObject({ type: 'object' });
      expect(action.schema.output).toMatchObject({ type: 'object' });
      expect(action.examples?.length).toBeGreaterThan(0);
    }

    const getRole = actions.find(a => a.name === 'get-role')!;
    expect(getRole.schema.input).toMatchObject({
      required: ['roleEntityRef'],
      properties: { roleEntityRef: { type: 'string' } },
    });
    expect(getRole.schema.output).toMatchObject({
      required: ['role', 'permissions', 'conditionalPolicies'],
    });
  });

  it('does not restrict discovery with a custom visibility permission', () => {
    const actionsRegistry = setup();

    // The framework visibility field only accepts basic permissions, while
    // the RBAC read permission is a resource permission. Authorization is
    // enforced by the RBAC backend on every invocation instead.
    for (const action of actionsRegistry.actions.values()) {
      expect(action.visibilityPermission).toBeUndefined();
    }
  });

  it('validates each example against the action schemas', () => {
    const actionsRegistry = setup();

    for (const action of actionsRegistry.actions.values()) {
      for (const example of action.examples ?? []) {
        expect(action.schema.input(z).safeParse(example.input).success).toBe(
          true,
        );
        expect(action.schema.output(z).safeParse(example.output).success).toBe(
          true,
        );
      }
    }
  });
});
