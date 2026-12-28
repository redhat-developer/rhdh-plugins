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
  catalogColumnWidthSchema,
  isCatalogColumnWidthPercent,
  normalizeCatalogColumnWidth,
} from './catalogColumnWidth';

describe('catalogColumnWidth', () => {
  describe('isCatalogColumnWidthPercent', () => {
    it.each(['1%', '20%', '100%', '12.5%'])('accepts %s', value => {
      expect(isCatalogColumnWidthPercent(value)).toBe(true);
    });

    it.each(['0%', '101%', '20px', '20', '50 %', '%20', ''])(
      'rejects %s',
      value => {
        expect(isCatalogColumnWidthPercent(value)).toBe(false);
      },
    );
  });

  describe('catalogColumnWidthSchema', () => {
    it('accepts percentage strings and bare numbers', () => {
      expect(catalogColumnWidthSchema.parse('20%')).toBe('20%');
      expect(catalogColumnWidthSchema.parse(20)).toBe(20);
      expect(catalogColumnWidthSchema.parse(100)).toBe(100);
    });

    it('rejects pixel strings and out-of-range values', () => {
      expect(() => catalogColumnWidthSchema.parse('400px')).toThrow();
      expect(() => catalogColumnWidthSchema.parse('0%')).toThrow();
      expect(() => catalogColumnWidthSchema.parse(0)).toThrow();
      expect(() => catalogColumnWidthSchema.parse(101)).toThrow();
    });
  });

  describe('normalizeCatalogColumnWidth', () => {
    it('passes percentage strings through and appends % to numbers', () => {
      expect(normalizeCatalogColumnWidth('40%')).toBe('40%');
      expect(normalizeCatalogColumnWidth(40)).toBe('40%');
    });
  });
});
