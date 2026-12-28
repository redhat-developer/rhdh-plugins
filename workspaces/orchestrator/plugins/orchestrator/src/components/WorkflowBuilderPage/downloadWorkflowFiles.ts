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

import JSZip from 'jszip';

import { getBuilderFileName, resolveWorkflowFileId } from './starterFiles';
import type { WorkflowBuilderFiles } from './types';

export type ZipFileEntry = {
  path: string;
  content: string;
};

/**
 * ZIP layout matches live prototype + 0.8 dataInputSchema:
 *   <id>.sw.yaml            (sibling to schemas/)
 *   template.yaml
 *   schemas/<id>.schema.json
 *   schemas/<id>.output.schema.json (only when non-empty)
 * Flat layout avoids double-nesting after unzip (new-workflow.zip already scopes)
 * and keeps dataInputSchema "schemas/<id>.schema.json" resolvable.
 */
export const getWorkflowZipEntries = (
  files: WorkflowBuilderFiles,
  workflowId: string,
): ZipFileEntry[] => {
  const entries: ZipFileEntry[] = [
    {
      path: getBuilderFileName('workflowYaml', workflowId),
      content: files.workflowYaml,
    },
    {
      path: getBuilderFileName('templateYaml', workflowId),
      content: files.templateYaml,
    },
    {
      path: `schemas/${getBuilderFileName('inputSchemaJson', workflowId)}`,
      content: files.inputSchemaJson,
    },
  ];

  if (files.outputSchemaJson.trim() !== '') {
    entries.push({
      path: `schemas/${getBuilderFileName('outputSchemaJson', workflowId)}`,
      content: files.outputSchemaJson,
    });
  }

  return entries;
};

export const getWorkflowZipFileName = (workflowId: string): string =>
  `${resolveWorkflowFileId(workflowId)}.zip`;

const triggerBlobDownload = (content: string | Blob, fileName: string) => {
  const blob =
    content instanceof Blob
      ? content
      : new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  anchor.click();
  URL.revokeObjectURL(url);
};

export const downloadActiveFile = (content: string, fileName: string): void => {
  triggerBlobDownload(content, fileName);
};

export const downloadWorkflowZip = async (
  files: WorkflowBuilderFiles,
  workflowId: string,
): Promise<void> => {
  const entries = getWorkflowZipEntries(files, workflowId);
  const zip = new JSZip();
  for (const entry of entries) {
    zip.file(entry.path, entry.content);
  }
  const blob = await zip.generateAsync({ type: 'blob' });
  triggerBlobDownload(blob, getWorkflowZipFileName(workflowId));
};
