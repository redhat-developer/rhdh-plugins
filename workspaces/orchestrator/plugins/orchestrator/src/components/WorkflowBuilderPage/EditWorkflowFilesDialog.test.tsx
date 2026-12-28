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

import '@testing-library/jest-dom';

import { fireEvent, render, screen, waitFor } from '@testing-library/react';

import { EditWorkflowFilesDialog } from './EditWorkflowFilesDialog';
import { createStarterWorkflowFiles } from './starterFiles';

jest.mock('../../hooks/useTranslation', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
}));

describe('EditWorkflowFilesDialog', () => {
  it('keeps drafts when switching tabs and applies exact text', async () => {
    const onApply = jest.fn();
    const files = createStarterWorkflowFiles();
    render(
      <EditWorkflowFilesDialog
        open
        files={files}
        workflowId="new-workflow"
        onClose={jest.fn()}
        onApply={onApply}
      />,
    );

    const editor = screen.getByTestId('builder-file-content');
    fireEvent.change(editor, {
      target: {
        value: `${files.workflowYaml}\n# keep-me\n`,
      },
    });

    fireEvent.click(screen.getByTestId('builder-file-tab-inputSchemaJson'));
    expect(screen.getByTestId('builder-file-content')).toHaveValue(
      files.inputSchemaJson,
    );

    fireEvent.click(screen.getByTestId('builder-file-tab-workflowYaml'));
    expect(screen.getByTestId('builder-file-content')).toHaveValue(
      `${files.workflowYaml}\n# keep-me\n`,
    );

    await waitFor(() =>
      expect(screen.getByTestId('builder-files-apply')).toBeEnabled(),
    );
    fireEvent.click(screen.getByTestId('builder-files-apply'));
    expect(onApply).toHaveBeenCalledTimes(1);
    const [appliedFiles] = onApply.mock.calls[0];
    expect(appliedFiles.workflowYaml).toContain('# keep-me');
  });

  it('shows live validation errors and disables Apply for invalid YAML', async () => {
    const onApply = jest.fn();
    const files = createStarterWorkflowFiles();
    render(
      <EditWorkflowFilesDialog
        open
        files={files}
        workflowId="new-workflow"
        onClose={jest.fn()}
        onApply={onApply}
      />,
    );

    fireEvent.change(screen.getByTestId('builder-file-content'), {
      target: { value: 'id: [\nbroken' },
    });

    expect(
      await screen.findByTestId('builder-files-validation-errors'),
    ).toBeInTheDocument();
    expect(screen.getByTestId('builder-files-apply')).toBeDisabled();

    fireEvent.click(screen.getByTestId('builder-files-apply'));
    expect(onApply).not.toHaveBeenCalled();
  });

  it('disables Apply when a transition target does not match a state', () => {
    const files = createStarterWorkflowFiles();
    const workflowYaml = `
id: "new-workflow"
version: "1.0"
specVersion: "0.8"
name: "New workflow"
start: "Start"
functions:
  - name: "sysout"
    type: custom
    operation: "sysout"
states:
  - name: "Start"
    type: operation
    actions:
      - name: "action"
        functionRef: "sysout"
    transition: "Step 2"
  - name: "Step 3"
    type: operation
    actions:
      - name: "action"
        functionRef: "sysout"
    end: true
`;
    render(
      <EditWorkflowFilesDialog
        open
        files={{ ...files, workflowYaml }}
        workflowId="new-workflow"
        onClose={jest.fn()}
        onApply={jest.fn()}
      />,
    );

    expect(
      screen.getByTestId('builder-files-validation-errors'),
    ).toBeInTheDocument();
    expect(
      screen.getByTestId('builder-files-validation-errors'),
    ).toHaveTextContent('builder.files.validation.unknownTargetTransition');
    // Dirty edit keeps Apply disabled while invalid.
    fireEvent.change(screen.getByTestId('builder-file-content'), {
      target: { value: `${workflowYaml}\n# note\n` },
    });
    expect(screen.getByTestId('builder-files-apply')).toBeDisabled();
  });

  it('shows not-ready alert and tab icons for starter files', () => {
    render(
      <EditWorkflowFilesDialog
        open
        files={createStarterWorkflowFiles()}
        workflowId="new-workflow"
        onClose={jest.fn()}
        onApply={jest.fn()}
      />,
    );

    expect(
      screen.getByTestId('builder-files-not-ready-alert'),
    ).toBeInTheDocument();
    expect(screen.getByText('builder.files.notReadyTitle')).toBeInTheDocument();
    expect(
      screen.getByText('builder.files.notReadyMissingFunction'),
    ).toBeInTheDocument();
    expect(
      screen.getByTestId('builder-file-tab-not-ready-workflowYaml'),
    ).toBeInTheDocument();
    expect(
      screen.getByTestId('builder-file-tab-not-ready-templateYaml'),
    ).toBeInTheDocument();
    expect(
      screen.queryByTestId('builder-file-tab-not-ready-inputSchemaJson'),
    ).not.toBeInTheDocument();
  });

  it('shows catalog component warning on the template tab', () => {
    render(
      <EditWorkflowFilesDialog
        open
        files={createStarterWorkflowFiles()}
        workflowId="new-workflow"
        onClose={jest.fn()}
        onApply={jest.fn()}
      />,
    );

    fireEvent.click(screen.getByTestId('builder-file-tab-templateYaml'));
    expect(
      screen.getByTestId('builder-files-not-ready-alert'),
    ).toBeInTheDocument();
    expect(
      screen.getByText('builder.files.notReadyMissingComponent'),
    ).toBeInTheDocument();
  });

  it('shows schema info alerts without not-ready banner', () => {
    render(
      <EditWorkflowFilesDialog
        open
        files={createStarterWorkflowFiles()}
        workflowId="new-workflow"
        onClose={jest.fn()}
        onApply={jest.fn()}
      />,
    );

    fireEvent.click(screen.getByTestId('builder-file-tab-inputSchemaJson'));
    expect(
      screen.getByTestId('builder-files-input-schema-alert'),
    ).toBeInTheDocument();
    expect(
      screen.queryByTestId('builder-files-not-ready-alert'),
    ).not.toBeInTheDocument();
    expect(screen.getByTestId('builder-files-ready-alert')).toHaveTextContent(
      'builder.files.readyInputSchema',
    );

    fireEvent.click(screen.getByTestId('builder-file-tab-outputSchemaJson'));
    expect(
      screen.getByTestId('builder-files-output-schema-alert'),
    ).toBeInTheDocument();
    // Starter output schema is empty — optional, so no “ready” success strip.
    expect(
      screen.queryByTestId('builder-files-ready-alert'),
    ).not.toBeInTheDocument();
  });

  it('keeps the input schema info alert when validation fails', async () => {
    render(
      <EditWorkflowFilesDialog
        open
        files={createStarterWorkflowFiles()}
        workflowId="new-workflow"
        onClose={jest.fn()}
        onApply={jest.fn()}
      />,
    );

    fireEvent.click(screen.getByTestId('builder-file-tab-inputSchemaJson'));
    fireEvent.change(screen.getByTestId('builder-file-content'), {
      target: { value: '{ not-json' },
    });

    expect(
      screen.getByTestId('builder-files-input-schema-alert'),
    ).toBeInTheDocument();
    expect(
      await screen.findByTestId('builder-files-validation-errors'),
    ).toBeInTheDocument();
    expect(
      screen.queryByTestId('builder-files-ready-alert'),
    ).not.toBeInTheDocument();
  });

  it('shows output schema ready only when the draft has content', () => {
    const files = {
      ...createStarterWorkflowFiles(),
      outputSchemaJson: '{\n  "type": "object"\n}\n',
    };
    render(
      <EditWorkflowFilesDialog
        open
        files={files}
        workflowId="new-workflow"
        onClose={jest.fn()}
        onApply={jest.fn()}
      />,
    );

    fireEvent.click(screen.getByTestId('builder-file-tab-outputSchemaJson'));
    expect(screen.getByTestId('builder-files-ready-alert')).toHaveTextContent(
      'builder.files.readyOutputSchema',
    );
  });

  it('shows ready success for valid workflow and template without authoring gaps', () => {
    const files = {
      ...createStarterWorkflowFiles(),
      workflowYaml: `id: "ready-workflow"
version: "1.0"
specVersion: "0.8"
name: "Ready"
start: "Start"
functions:
  - name: "do-work"
    type: "custom"
    operation: "doWork"
states:
  - name: "Start"
    type: "operation"
    actions:
      - functionRef:
          refName: "do-work"
    end: true
`,
      templateYaml: `apiVersion: scaffolder.backstage.io/v1beta3
kind: Template
metadata:
  name: ready-workflow
  title: Ready
spec:
  type: workflow
  owner: group:default/team
  parameters:
    - title: Catalog
      required:
        - componentRef
      properties:
        componentRef:
          title: Component
          type: string
          default: component:default/service
  steps:
    - id: run
      name: Run
      action: orchestrator:run
`,
    };

    render(
      <EditWorkflowFilesDialog
        open
        files={files}
        workflowId="ready-workflow"
        onClose={jest.fn()}
        onApply={jest.fn()}
      />,
    );

    expect(screen.getByTestId('builder-files-ready-alert')).toHaveTextContent(
      'builder.files.readyWorkflow',
    );
    expect(
      screen.queryByTestId('builder-files-not-ready-alert'),
    ).not.toBeInTheDocument();

    fireEvent.click(screen.getByTestId('builder-file-tab-templateYaml'));
    expect(screen.getByTestId('builder-files-ready-alert')).toHaveTextContent(
      'builder.files.readyTemplate',
    );
  });

  it('allows applying when the input schema is empty', async () => {
    const onApply = jest.fn();
    const files = {
      ...createStarterWorkflowFiles(),
      inputSchemaJson: '',
    };

    render(
      <EditWorkflowFilesDialog
        open
        files={files}
        workflowId="new-workflow"
        onClose={jest.fn()}
        onApply={onApply}
      />,
    );

    fireEvent.click(screen.getByTestId('builder-file-tab-inputSchemaJson'));
    expect(
      screen.queryByTestId('builder-files-validation-errors'),
    ).not.toBeInTheDocument();

    // Dirty edit elsewhere keeps Apply enabled with no input schema.
    fireEvent.click(screen.getByTestId('builder-file-tab-workflowYaml'));
    fireEvent.change(screen.getByTestId('builder-file-content'), {
      target: { value: `${files.workflowYaml}\n# edited\n` },
    });
    await waitFor(() =>
      expect(screen.getByTestId('builder-files-apply')).toBeEnabled(),
    );
  });

  it('downloads the active file when clicking Download', async () => {
    const files = createStarterWorkflowFiles();
    const createObjectURLMock = jest
      .spyOn(URL, 'createObjectURL')
      .mockReturnValue('blob:mock-url');
    const revokeObjectURLMock = jest
      .spyOn(URL, 'revokeObjectURL')
      .mockImplementation(() => {});
    const clickMock = jest.fn();
    const originalCreateElement = document.createElement.bind(document);
    jest.spyOn(document, 'createElement').mockImplementation(((
      tagName: string,
    ) => {
      if (tagName === 'a') {
        return {
          href: '',
          download: '',
          click: clickMock,
        } as unknown as HTMLAnchorElement;
      }
      return originalCreateElement(tagName as any);
    }) as any);

    render(
      <EditWorkflowFilesDialog
        open
        files={files}
        workflowId="new-workflow"
        onClose={jest.fn()}
        onApply={jest.fn()}
      />,
    );

    fireEvent.click(screen.getByTestId('builder-files-download'));
    expect(createObjectURLMock).toHaveBeenCalledTimes(1);
    expect(clickMock).toHaveBeenCalledTimes(1);
    expect(revokeObjectURLMock).toHaveBeenCalledWith('blob:mock-url');

    jest.restoreAllMocks();
  });

  it('triggers ZIP download when clicking Download ZIP', async () => {
    const files = createStarterWorkflowFiles();
    const createObjectURLMock = jest
      .spyOn(URL, 'createObjectURL')
      .mockReturnValue('blob:zip-url');
    const revokeObjectURLMock = jest
      .spyOn(URL, 'revokeObjectURL')
      .mockImplementation(() => {});
    const clickMock = jest.fn();
    const originalCreateElement = document.createElement.bind(document);
    jest.spyOn(document, 'createElement').mockImplementation(((
      tagName: string,
    ) => {
      if (tagName === 'a') {
        return {
          href: '',
          download: '',
          click: clickMock,
        } as unknown as HTMLAnchorElement;
      }
      return originalCreateElement(tagName as any);
    }) as any);

    render(
      <EditWorkflowFilesDialog
        open
        files={files}
        workflowId="new-workflow"
        onClose={jest.fn()}
        onApply={jest.fn()}
      />,
    );

    fireEvent.click(screen.getByTestId('builder-files-download-zip'));
    // Wait for async ZIP generation
    await waitFor(() => expect(createObjectURLMock).toHaveBeenCalledTimes(1));
    expect(clickMock).toHaveBeenCalledTimes(1);
    expect(revokeObjectURLMock).toHaveBeenCalledWith('blob:zip-url');

    jest.restoreAllMocks();
  });
});
