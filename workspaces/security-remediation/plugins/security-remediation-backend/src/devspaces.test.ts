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

import type { Entity } from '@backstage/catalog-model';

import {
  buildDevSpacesUrl,
  devfilePathFromEntity,
  repositoryUrlFromEntity,
} from './devspaces';

function entity(annotations: Record<string, string> = {}): Entity {
  return {
    apiVersion: 'backstage.io/v1alpha1',
    kind: 'Component',
    metadata: { name: 'demo', annotations },
    spec: { type: 'service', owner: 'guests', lifecycle: 'production' },
  };
}

describe('repositoryUrlFromEntity', () => {
  it('reads the standard source location', () => {
    expect(
      repositoryUrlFromEntity(
        entity({
          'backstage.io/source-location': 'url:https://github.com/acme/app',
        }),
      ),
    ).toBe('https://github.com/acme/app');
  });

  it('reduces a tree URL to the repository root', () => {
    expect(
      repositoryUrlFromEntity(
        entity({
          'backstage.io/source-location':
            'url:https://gitlab.com/acme/app/-/tree/main/src/main',
        }),
      ),
    ).toBe('https://gitlab.com/acme/app');
  });

  it('prefers the explicit Dev Spaces override', () => {
    expect(
      repositoryUrlFromEntity(
        entity({
          'backstage.io/source-location': 'url:https://github.com/acme/old',
          'security-remediation.io/devspaces-repo':
            'https://github.com/acme/new',
        }),
      ),
    ).toBe('https://github.com/acme/new');
  });

  it('ignores missing and non-HTTP locations', () => {
    expect(repositoryUrlFromEntity(entity())).toBeUndefined();
    expect(
      repositoryUrlFromEntity(
        entity({ 'backstage.io/source-location': 'file:./catalog' }),
      ),
    ).toBeUndefined();
  });
});

describe('devfilePathFromEntity', () => {
  it('strips a leading slash', () => {
    expect(
      devfilePathFromEntity(
        entity({
          'security-remediation.io/devspaces-devfile': '/my-app/devfile.yaml',
        }),
      ),
    ).toBe('my-app/devfile.yaml');
  });
});

describe('buildDevSpacesUrl', () => {
  it('builds a reusable factory URL with the editor and devfile path', () => {
    expect(
      buildDevSpacesUrl({
        baseUrl: 'https://devspaces.example/',
        repositoryUrl: 'https://github.com/acme/app',
        editor: 'che-incubator/che-code/latest',
        devfilePath: 'my-app/devfile.yaml',
      }),
    ).toBe(
      'https://devspaces.example#https://github.com/acme/app?che-editor=che-incubator%2Fche-code%2Flatest&devfilePath=my-app%2Fdevfile.yaml',
    );
  });

  it('omits the devfile parameter when no path is known', () => {
    expect(
      buildDevSpacesUrl({
        baseUrl: 'https://devspaces.example',
        repositoryUrl: 'https://github.com/acme/app',
        editor: 'che-incubator/che-code/latest',
      }),
    ).toBe(
      'https://devspaces.example#https://github.com/acme/app?che-editor=che-incubator%2Fche-code%2Flatest',
    );
  });
});
