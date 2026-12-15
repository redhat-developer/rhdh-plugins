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

import { mockServices } from '@backstage/backend-test-utils';
import {
  AI_ASSET_SOURCE_ANNOTATION,
  AI_ASSET_VERSION_SCHEME_ANNOTATION,
  AI_SOURCE_REF_ANNOTATION,
  validateAIAssetMetadata,
  validateSourceLocation,
} from '@red-hat-developer-hub/backstage-plugin-ai-catalog-entity-provider-sdk';

import {
  buildAgentEntity,
  buildAgentSourceLocation,
  buildModelServerEntity,
  buildModelSourceLocation,
  OGX_VERSION_SOURCE_OPTIONS,
  toValidatedPage,
} from './ogxEntities';

describe('OGX entity builders', () => {
  it('emits Locations accepted by validateSourceLocation and assets accepted by validateAIAssetMetadata', () => {
    const warn = jest.fn();
    for (const location of [
      buildModelSourceLocation(),
      buildAgentSourceLocation(),
    ]) {
      expect(() => validateSourceLocation(location)).not.toThrow();
      expect(location.spec).toEqual({});
    }
    for (const asset of [
      buildModelServerEntity(
        { baseUrl: 'http://ogx', serverVersion: 'v1.0' },
        [],
      ),
      buildAgentEntity({ id: 'a', name: 'A', version: '20261210' }),
    ]) {
      expect(() =>
        validateAIAssetMetadata(asset, {
          sourceOptions: OGX_VERSION_SOURCE_OPTIONS,
          warn,
        }),
      ).not.toThrow();
    }
    expect(warn).not.toHaveBeenCalled();
  });

  it('keeps source references equal to the Location self-references', () => {
    expect(
      buildModelServerEntity({ baseUrl: 'http://ogx' }, []).metadata
        .annotations?.[AI_ASSET_SOURCE_ANNOTATION],
    ).toBe(
      buildModelSourceLocation().metadata.annotations?.[
        AI_SOURCE_REF_ANNOTATION
      ],
    );
    expect(
      buildAgentEntity({ id: 'a', name: 'A' }).metadata.annotations?.[
        AI_ASSET_SOURCE_ANNOTATION
      ],
    ).toBe(
      buildAgentSourceLocation().metadata.annotations?.[
        AI_SOURCE_REF_ANNOTATION
      ],
    );
  });

  it('never exposes credentials or configuration in source Locations', () => {
    const serialized = JSON.stringify([
      buildModelSourceLocation(),
      buildAgentSourceLocation(),
    ]);
    expect(serialized).not.toMatch(/apiKey|caData|Bearer|http/);
  });
});

describe('toValidatedPage', () => {
  it('omits and logs a rejected record while keeping valid peers', () => {
    const logger = mockServices.logger.mock();
    const valid = buildAgentEntity({ id: 'valid', name: 'Valid' });
    const rejected = buildAgentEntity({ id: 'bad', name: 'Bad' });
    rejected.metadata.annotations![AI_ASSET_SOURCE_ANNOTATION] = 'ogx';
    const badLocation = buildAgentSourceLocation();
    badLocation.spec = { target: 'https://example.test/catalog-info.yaml' };

    const page = toValidatedPage(
      [buildAgentSourceLocation(), rejected, badLocation, valid],
      { providerName: 'ogx-agent-entity-provider', logger },
    );

    expect(page.map(d => [d.entity.kind, d.entity.metadata.name])).toEqual([
      ['Location', 'ai-source-ogx-agents'],
      ['AiResource', 'ogx-agent-valid'],
    ]);
    expect(page.every(d => d.locationKey === 'ogx-agent-entity-provider')).toBe(
      true,
    );
    expect(logger.warn).toHaveBeenCalledTimes(2);
    expect(logger.warn).toHaveBeenCalledWith(
      expect.stringContaining('airesource:default/ogx-agent-bad'),
    );
  });

  it('forwards unfamiliar-scheme warnings to the provider logger', () => {
    const logger = mockServices.logger.mock();
    const entity = buildAgentEntity({ id: 'ext', name: 'Ext' });
    entity.metadata.annotations![AI_ASSET_VERSION_SCHEME_ANNOTATION] =
      'external-v1';

    const page = toValidatedPage([entity], {
      providerName: 'ogx-agent-entity-provider',
      logger,
    });

    expect(page).toHaveLength(1);
    expect(logger.warn).toHaveBeenCalledWith(
      expect.stringContaining('external-v1'),
    );
  });
});
