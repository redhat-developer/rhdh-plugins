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
  downloadActiveFile,
  downloadWorkflowZip,
  getWorkflowZipEntries,
  getWorkflowZipFileName,
} from './downloadWorkflowFiles';
import { createStarterWorkflowFiles } from './starterFiles';

describe('downloadWorkflowFiles', () => {
  describe('getWorkflowZipEntries', () => {
    it('creates entries with flat prototype paths', () => {
      const files = createStarterWorkflowFiles();
      const withOutput: typeof files = {
        ...files,
        outputSchemaJson: JSON.stringify({ type: 'object' }),
      };
      const entries = getWorkflowZipEntries(withOutput, 'new-workflow');

      expect(entries).toHaveLength(4);
      expect(entries.map(e => e.path)).toEqual([
        'new-workflow.sw.yaml',
        'template.yaml',
        'schemas/new-workflow.schema.json',
        'schemas/new-workflow.output.schema.json',
      ]);
      expect(entries[0].content).toBe(withOutput.workflowYaml);
      expect(entries[1].content).toBe(withOutput.templateYaml);
      expect(entries[2].content).toBe(withOutput.inputSchemaJson);
      expect(entries[3].content).toBe(withOutput.outputSchemaJson);
    });

    it('omits empty output schema', () => {
      const files = createStarterWorkflowFiles();
      expect(files.outputSchemaJson).toBe('');
      const entries = getWorkflowZipEntries(files, 'new-workflow');
      expect(entries).toHaveLength(3);
      expect(entries.map(e => e.path)).toEqual([
        'new-workflow.sw.yaml',
        'template.yaml',
        'schemas/new-workflow.schema.json',
      ]);
    });

    it('uses workflowId for file names', () => {
      const files = createStarterWorkflowFiles();
      const entries = getWorkflowZipEntries(
        { ...files, outputSchemaJson: '{}' },
        'my-workflow',
      );
      expect(entries[0].path).toBe('my-workflow.sw.yaml');
      expect(entries[2].path).toBe('schemas/my-workflow.schema.json');
      expect(entries[3].path).toBe('schemas/my-workflow.output.schema.json');
    });
  });

  describe('getWorkflowZipFileName', () => {
    it('returns zip name from workflowId', () => {
      expect(getWorkflowZipFileName('new-workflow')).toBe('new-workflow.zip');
      expect(getWorkflowZipFileName('')).toBe('new-workflow.zip');
    });
  });

  describe('downloadActiveFile', () => {
    let createObjectURLMock: jest.SpyInstance;
    let revokeObjectURLMock: jest.SpyInstance;
    let createElementSpy: jest.SpyInstance;
    let clickMock: jest.Mock;

    beforeEach(() => {
      createObjectURLMock = jest
        .spyOn(URL, 'createObjectURL')
        .mockReturnValue('blob:mock-url');
      revokeObjectURLMock = jest
        .spyOn(URL, 'revokeObjectURL')
        .mockImplementation(() => {});
      clickMock = jest.fn();
      createElementSpy = jest.spyOn(document, 'createElement').mockReturnValue({
        href: '',
        download: '',
        click: clickMock,
      } as unknown as HTMLAnchorElement);
    });

    afterEach(() => {
      jest.restoreAllMocks();
    });

    it('triggers download with correct filename', () => {
      downloadActiveFile('hello', 'test.yaml');

      expect(createObjectURLMock).toHaveBeenCalledTimes(1);
      expect(createElementSpy).toHaveBeenCalledWith('a');
      expect(clickMock).toHaveBeenCalledTimes(1);
      expect(revokeObjectURLMock).toHaveBeenCalledWith('blob:mock-url');
    });
  });

  describe('downloadWorkflowZip', () => {
    let createObjectURLMock: jest.SpyInstance;
    let revokeObjectURLMock: jest.SpyInstance;
    let clickMock: jest.Mock;

    beforeEach(() => {
      createObjectURLMock = jest
        .spyOn(URL, 'createObjectURL')
        .mockReturnValue('blob:zip-url');
      revokeObjectURLMock = jest
        .spyOn(URL, 'revokeObjectURL')
        .mockImplementation(() => {});
      clickMock = jest.fn();
      jest.spyOn(document, 'createElement').mockReturnValue({
        href: '',
        download: '',
        click: clickMock,
      } as unknown as HTMLAnchorElement);
    });

    afterEach(() => {
      jest.restoreAllMocks();
    });

    it('generates a ZIP with 3 entries when output is empty and triggers download', async () => {
      const files = createStarterWorkflowFiles();
      await downloadWorkflowZip(files, 'new-workflow');

      expect(createObjectURLMock).toHaveBeenCalledTimes(1);
      expect(clickMock).toHaveBeenCalledTimes(1);
      expect(revokeObjectURLMock).toHaveBeenCalledWith('blob:zip-url');

      const entries = getWorkflowZipEntries(files, 'new-workflow');
      expect(entries.map(e => e.path).sort()).toEqual([
        'new-workflow.sw.yaml',
        'schemas/new-workflow.schema.json',
        'template.yaml',
      ]);
      expect(entries.some(e => e.path.endsWith('.output.schema.json'))).toBe(
        false,
      );
    });
  });
});
