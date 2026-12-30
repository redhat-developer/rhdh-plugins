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

import type { ReactElement } from 'react';

import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import {
  NOTEBOOK_MAX_FILE_SIZE_BYTES,
  NOTEBOOK_MAX_FILES,
  NOTEBOOK_MAX_TITLE_LENGTH,
} from '../../const';
import { mockUseTranslation } from '../../test-utils/mockTranslations';
import { MuiThemeTestProvider } from '../../test-utils/MuiThemeTestProvider';
import { AddDocumentModal } from '../notebooks/AddDocumentModal';

jest.mock('../../hooks/useTranslation', () => ({
  useTranslation: jest.fn(() => mockUseTranslation()),
}));

const mockMutateAsync = jest.fn();
jest.mock('../../hooks/notebooks/useUploadDocument', () => ({
  useUploadDocument: () => ({
    mutateAsync: mockMutateAsync,
  }),
}));

describe('AddDocumentModal', () => {
  const defaultProps = {
    isOpen: true,
    onClose: jest.fn(),
    sessionId: 'test-session-id',
    existingDocumentNames: [],
    onFilesUploading: jest.fn(),
    onUploadStarted: jest.fn(),
    onUploadFailed: jest.fn(),
    onDuplicatesFound: jest.fn(),
  };

  const renderWithTheme = (ui: ReactElement) =>
    render(ui, { wrapper: MuiThemeTestProvider });

  beforeEach(() => {
    jest.clearAllMocks();
    mockMutateAsync.mockResolvedValue({ document_id: 'test-doc-id' });
  });

  it('should render the modal when open', () => {
    renderWithTheme(<AddDocumentModal {...defaultProps} />);

    expect(screen.getByText('Add resources')).toBeInTheDocument();
    expect(
      screen.getByText('Drag and drop files here, or click to browse'),
    ).toBeInTheDocument();
  });

  it('should not render when isOpen is false', () => {
    renderWithTheme(<AddDocumentModal {...defaultProps} isOpen={false} />);

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('should render Cancel and Add buttons', () => {
    renderWithTheme(<AddDocumentModal {...defaultProps} />);

    expect(screen.getByRole('button', { name: 'Cancel' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Add' })).toBeInTheDocument();
  });

  it('should have Add button disabled when no files selected', () => {
    renderWithTheme(<AddDocumentModal {...defaultProps} />);

    const addButton = screen.getByRole('button', { name: 'Add' });
    expect(addButton).toBeDisabled();
  });

  it('should call onClose when Cancel button is clicked', () => {
    renderWithTheme(<AddDocumentModal {...defaultProps} />);

    const cancelButton = screen.getByRole('button', { name: 'Cancel' });
    fireEvent.click(cancelButton);

    expect(defaultProps.onClose).toHaveBeenCalledTimes(1);
  });

  it('should call onClose when close icon is clicked', () => {
    renderWithTheme(<AddDocumentModal {...defaultProps} />);

    const closeButton = screen.getByRole('button', { name: 'Close' });
    fireEvent.click(closeButton);

    expect(defaultProps.onClose).toHaveBeenCalledTimes(1);
  });

  it('should open the file picker when click to browse is used', () => {
    const clickSpy = jest.spyOn(HTMLInputElement.prototype, 'click');
    renderWithTheme(<AddDocumentModal {...defaultProps} />);

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Drag and drop files here, or click to browse',
      }),
    );

    expect(clickSpy).toHaveBeenCalled();
    clickSpy.mockRestore();
  });

  it('should display file list when files are dropped', async () => {
    renderWithTheme(<AddDocumentModal {...defaultProps} />);

    const dropzone = screen
      .getByText('Drag and drop files here, or click to browse')
      .closest('div');
    const file = new File(['content'], 'test-file.txt', { type: 'text/plain' });

    fireEvent.drop(dropzone!, {
      dataTransfer: {
        files: [file],
        types: ['Files'],
      },
    });

    await waitFor(() => {
      expect(screen.getByText('test-file.txt')).toBeInTheDocument();
    });
  });

  it('should update Add button count when files are selected', async () => {
    renderWithTheme(<AddDocumentModal {...defaultProps} />);

    const dropzone = screen
      .getByText('Drag and drop files here, or click to browse')
      .closest('div');
    const file = new File(['content'], 'test-file.txt', { type: 'text/plain' });

    fireEvent.drop(dropzone!, {
      dataTransfer: {
        files: [file],
        types: ['Files'],
      },
    });

    await waitFor(() => {
      expect(
        screen.getByRole('button', { name: 'Add (1)' }),
      ).toBeInTheDocument();
    });
  });

  it('should not auto-close modal after file drop', async () => {
    renderWithTheme(<AddDocumentModal {...defaultProps} />);

    const dropzone = screen
      .getByText('Drag and drop files here, or click to browse')
      .closest('div');
    const file = new File(['content'], 'test-file.txt', { type: 'text/plain' });

    fireEvent.drop(dropzone!, {
      dataTransfer: {
        files: [file],
        types: ['Files'],
      },
    });

    await waitFor(() => {
      expect(screen.getByText('test-file.txt')).toBeInTheDocument();
    });

    expect(defaultProps.onClose).not.toHaveBeenCalled();
  });

  it('should trigger upload and close when Add button is clicked', async () => {
    renderWithTheme(<AddDocumentModal {...defaultProps} />);

    const dropzone = screen
      .getByText('Drag and drop files here, or click to browse')
      .closest('div');
    const file = new File(['content'], 'test-file.txt', { type: 'text/plain' });

    fireEvent.drop(dropzone!, {
      dataTransfer: {
        files: [file],
        types: ['Files'],
      },
    });

    await waitFor(() => {
      expect(
        screen.getByRole('button', { name: 'Add (1)' }),
      ).not.toBeDisabled();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Add (1)' }));

    await waitFor(() => {
      expect(defaultProps.onFilesUploading).toHaveBeenCalledWith([file]);
      expect(mockMutateAsync).toHaveBeenCalledWith({
        sessionId: 'test-session-id',
        file,
      });
      expect(defaultProps.onClose).toHaveBeenCalled();
    });
  });

  it('should allow removing files from the list', async () => {
    renderWithTheme(<AddDocumentModal {...defaultProps} />);

    const dropzone = screen
      .getByText('Drag and drop files here, or click to browse')
      .closest('div');
    const file = new File(['content'], 'test-file.txt', { type: 'text/plain' });

    fireEvent.drop(dropzone!, {
      dataTransfer: {
        files: [file],
        types: ['Files'],
      },
    });

    await waitFor(() => {
      expect(screen.getByText('test-file.txt')).toBeInTheDocument();
    });

    const removeButton = screen.getByRole('button', {
      name: 'Remove test-file.txt',
    });
    fireEvent.click(removeButton);

    await waitFor(() => {
      expect(screen.queryByText('test-file.txt')).not.toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Add' })).toBeDisabled();
    });
  });

  it('should clear selected files when modal is closed', async () => {
    const { rerender } = renderWithTheme(
      <AddDocumentModal {...defaultProps} />,
    );

    const dropzone = screen
      .getByText('Drag and drop files here, or click to browse')
      .closest('div');
    const file = new File(['content'], 'test-file.txt', { type: 'text/plain' });

    fireEvent.drop(dropzone!, {
      dataTransfer: {
        files: [file],
        types: ['Files'],
      },
    });

    await waitFor(() => {
      expect(screen.getByText('test-file.txt')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    rerender(<AddDocumentModal {...defaultProps} isOpen />);

    expect(screen.queryByText('test-file.txt')).not.toBeInTheDocument();
  });

  it('should show disabled dropzone with tooltip when file limit is reached', () => {
    const existingNames = Array.from({ length: 10 }, (_, i) => `file-${i}.txt`);
    renderWithTheme(
      <AddDocumentModal
        {...defaultProps}
        existingDocumentNames={existingNames}
      />,
    );

    expect(
      screen.getByText('Drag and drop files here, or click to browse'),
    ).toBeInTheDocument();
    expect(screen.getByText('Maximum file size is 25 MB.')).toBeInTheDocument();
    expect(screen.getByText('Supported formats:')).toBeInTheDocument();
  });

  it('should call onDuplicatesFound when Add is clicked with duplicate files', async () => {
    renderWithTheme(
      <AddDocumentModal
        {...defaultProps}
        existingDocumentNames={['existing-file.txt']}
      />,
    );

    const dropzone = screen
      .getByText('Drag and drop files here, or click to browse')
      .closest('div');
    const existingFile = new File(['content'], 'existing-file.txt', {
      type: 'text/plain',
    });
    const newFile = new File(['content'], 'new-file.txt', {
      type: 'text/plain',
    });

    fireEvent.drop(dropzone!, {
      dataTransfer: {
        files: [existingFile, newFile],
        types: ['Files'],
      },
    });

    await waitFor(() => {
      expect(screen.getByText('new-file.txt')).toBeInTheDocument();
      expect(screen.getByText('existing-file.txt')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Add (2)' }));

    await waitFor(() => {
      expect(defaultProps.onDuplicatesFound).toHaveBeenCalledWith(
        [existingFile],
        [existingFile, newFile],
      );
    });
  });

  describe('create mode', () => {
    const onCreate = jest.fn();
    const createProps = {
      isOpen: true,
      onClose: jest.fn(),
      mode: 'create' as const,
      onCreate,
    };

    beforeEach(() => {
      jest.clearAllMocks();
      onCreate.mockResolvedValue(undefined);
    });

    const nameField = () =>
      screen.getByRole('textbox', { name: /Notebook name/i });

    const dropFiles = (files: File[]) => {
      const dropzone = screen
        .getByText('Drag and drop files here, or click to browse')
        .closest('div');
      fireEvent.drop(dropzone!, {
        dataTransfer: {
          files,
          types: ['Files'],
        },
      });
    };

    const textFile = (name: string) =>
      new File(['content'], name, { type: 'text/plain' });

    it('should render create title and name field', () => {
      renderWithTheme(<AddDocumentModal {...createProps} />);

      expect(screen.getByText('Create a new notebook')).toBeInTheDocument();
      expect(nameField()).toBeInTheDocument();
      expect(nameField()).toHaveValue('Untitled Notebook');
      expect(
        screen.getByRole('button', { name: 'Create' }),
      ).toBeInTheDocument();
    });

    it('should autofocus the name field', () => {
      renderWithTheme(<AddDocumentModal {...createProps} />);

      expect(nameField()).toHaveFocus();
    });

    it('should disable Create when name is empty', () => {
      renderWithTheme(<AddDocumentModal {...createProps} />);

      fireEvent.change(nameField(), {
        target: { value: '   ' },
      });

      expect(screen.getByRole('button', { name: 'Create' })).toBeDisabled();
    });

    it('should call onCreate with name and files and close on success', async () => {
      renderWithTheme(<AddDocumentModal {...createProps} />);

      fireEvent.change(nameField(), {
        target: { value: 'My Notebook' },
      });

      const dropzone = screen
        .getByText('Drag and drop files here, or click to browse')
        .closest('div');
      const file = new File(['content'], 'notes.txt', { type: 'text/plain' });

      fireEvent.drop(dropzone!, {
        dataTransfer: {
          files: [file],
          types: ['Files'],
        },
      });

      await waitFor(() => {
        expect(
          screen.getByRole('button', { name: 'Create (1)' }),
        ).toBeInTheDocument();
      });

      fireEvent.click(screen.getByRole('button', { name: 'Create (1)' }));

      await waitFor(() => {
        expect(onCreate).toHaveBeenCalledWith({
          name: 'My Notebook',
          files: [file],
        });
        expect(createProps.onClose).toHaveBeenCalled();
      });
    });

    it('should keep the modal open and show an error when create fails', async () => {
      onCreate.mockRejectedValueOnce(new Error('create failed'));
      renderWithTheme(<AddDocumentModal {...createProps} />);

      fireEvent.change(nameField(), {
        target: { value: 'My Notebook' },
      });

      fireEvent.click(screen.getByRole('button', { name: 'Create' }));

      await waitFor(() => {
        expect(
          screen.getByText('Failed to create notebook. Please try again.'),
        ).toBeInTheDocument();
      });

      expect(createProps.onClose).not.toHaveBeenCalled();
      expect(nameField()).toHaveValue('My Notebook');
      expect(screen.getByRole('button', { name: 'Create' })).not.toBeDisabled();
    });

    it('should keep the modal open while create is pending', async () => {
      let resolveCreate: (() => void) | undefined;
      onCreate.mockImplementation(
        () =>
          new Promise<void>(resolve => {
            resolveCreate = resolve;
          }),
      );

      renderWithTheme(<AddDocumentModal {...createProps} />);

      fireEvent.change(nameField(), {
        target: { value: 'My Notebook' },
      });
      fireEvent.click(screen.getByRole('button', { name: 'Create' }));

      await waitFor(() => {
        expect(onCreate).toHaveBeenCalled();
        expect(screen.getByRole('button', { name: 'Create' })).toBeDisabled();
        expect(screen.getByRole('button', { name: 'Cancel' })).toBeDisabled();
      });
      expect(createProps.onClose).not.toHaveBeenCalled();

      resolveCreate?.();

      await waitFor(() => {
        expect(createProps.onClose).toHaveBeenCalled();
      });
    });

    it('should not call onCreate when Cancel is clicked', () => {
      renderWithTheme(<AddDocumentModal {...createProps} />);

      fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));

      expect(onCreate).not.toHaveBeenCalled();
      expect(createProps.onClose).toHaveBeenCalled();
    });

    it('should create with the default name and no files', async () => {
      renderWithTheme(<AddDocumentModal {...createProps} />);

      expect(screen.getByRole('button', { name: 'Create' })).toBeEnabled();
      fireEvent.click(screen.getByRole('button', { name: 'Create' }));

      await waitFor(() => {
        expect(onCreate).toHaveBeenCalledWith({
          name: 'Untitled Notebook',
          files: [],
        });
        expect(createProps.onClose).toHaveBeenCalled();
      });
      expect(mockMutateAsync).not.toHaveBeenCalled();
    });

    it('should trim the name before creating', async () => {
      renderWithTheme(<AddDocumentModal {...createProps} />);

      fireEvent.change(nameField(), {
        target: { value: '  My Notebook  ' },
      });
      fireEvent.click(screen.getByRole('button', { name: 'Create' }));

      await waitFor(() => {
        expect(onCreate).toHaveBeenCalledWith({
          name: 'My Notebook',
          files: [],
        });
      });
    });

    it('should not call onCreate when the name is only whitespace', () => {
      renderWithTheme(<AddDocumentModal {...createProps} />);

      fireEvent.change(nameField(), {
        target: { value: '   ' },
      });
      fireEvent.click(screen.getByRole('button', { name: 'Create' }));

      expect(onCreate).not.toHaveBeenCalled();
      expect(createProps.onClose).not.toHaveBeenCalled();
    });

    it('should ignore a name longer than the maximum length', () => {
      renderWithTheme(<AddDocumentModal {...createProps} />);

      expect(nameField()).toHaveAttribute(
        'maxlength',
        String(NOTEBOOK_MAX_TITLE_LENGTH),
      );

      const maxName = 'a'.repeat(NOTEBOOK_MAX_TITLE_LENGTH);
      fireEvent.change(nameField(), { target: { value: maxName } });
      expect(nameField()).toHaveValue(maxName);

      fireEvent.change(nameField(), { target: { value: `${maxName}b` } });
      expect(nameField()).toHaveValue(maxName);
    });

    it('should clear the name and disable Create', () => {
      renderWithTheme(<AddDocumentModal {...createProps} />);

      fireEvent.click(
        screen.getByRole('button', { name: 'Clear notebook name' }),
      );

      expect(nameField()).toHaveValue('');
      expect(screen.getByRole('button', { name: 'Create' })).toBeDisabled();
    });

    it('should not call onCreate when the close icon is clicked', () => {
      renderWithTheme(<AddDocumentModal {...createProps} />);

      fireEvent.change(nameField(), { target: { value: 'Discard me' } });
      fireEvent.click(screen.getByRole('button', { name: 'Close' }));

      expect(onCreate).not.toHaveBeenCalled();
      expect(createProps.onClose).toHaveBeenCalled();
    });

    it('should dismiss on Escape without creating', async () => {
      const user = userEvent.setup();
      renderWithTheme(<AddDocumentModal {...createProps} />);

      fireEvent.change(nameField(), { target: { value: 'Discard me' } });
      await user.keyboard('{Escape}');

      expect(onCreate).not.toHaveBeenCalled();
      expect(createProps.onClose).toHaveBeenCalled();
    });

    it('should dismiss on backdrop click without creating', async () => {
      const user = userEvent.setup();
      renderWithTheme(<AddDocumentModal {...createProps} />);

      fireEvent.change(nameField(), { target: { value: 'Discard me' } });
      const backdrop = document.querySelector('.MuiBackdrop-root');
      expect(backdrop).not.toBeNull();
      await user.click(backdrop as HTMLElement);

      expect(onCreate).not.toHaveBeenCalled();
      expect(createProps.onClose).toHaveBeenCalled();
    });

    it('should ignore dismiss while create is pending', async () => {
      const user = userEvent.setup();
      let resolveCreate: (() => void) | undefined;
      onCreate.mockImplementation(
        () =>
          new Promise<void>(resolve => {
            resolveCreate = resolve;
          }),
      );
      renderWithTheme(<AddDocumentModal {...createProps} />);

      fireEvent.click(screen.getByRole('button', { name: 'Create' }));

      await waitFor(() => {
        expect(nameField()).toBeDisabled();
        expect(screen.getByRole('button', { name: 'Close' })).toBeDisabled();
        expect(
          screen.getByRole('button', {
            name: 'Drag and drop files here, or click to browse',
          }),
        ).toHaveAttribute('tabindex', '-1');
      });

      await user.keyboard('{Escape}');
      const backdrop = document.querySelector('.MuiBackdrop-root');
      expect(backdrop).not.toBeNull();
      await user.click(backdrop as HTMLElement);
      fireEvent.click(screen.getByRole('button', { name: 'Close' }));

      expect(createProps.onClose).not.toHaveBeenCalled();
      expect(screen.getByRole('dialog')).toBeInTheDocument();

      resolveCreate?.();
      await waitFor(() => {
        expect(createProps.onClose).toHaveBeenCalled();
      });
    });

    it('should show the same format and size guidance as add resources', () => {
      renderWithTheme(<AddDocumentModal {...createProps} />);

      expect(screen.getByText('Supported formats:')).toBeInTheDocument();
      expect(
        screen.getByText('Maximum file size is 25 MB.'),
      ).toBeInTheDocument();
      for (const label of ['TXT', 'MD', 'PDF', 'JSON', 'YAML', 'LOG']) {
        expect(screen.getByText(label)).toBeInTheDocument();
      }
    });

    it('should not stage an unsupported file type', async () => {
      renderWithTheme(<AddDocumentModal {...createProps} />);

      dropFiles([textFile('notes.exe')]);

      await waitFor(() => {
        expect(
          screen.getByText(
            'Upload error: Unsupported file type(s) found. Please upload only supported file types.',
          ),
        ).toBeInTheDocument();
      });
      expect(screen.queryByText('notes.exe')).not.toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Create' })).toBeEnabled();
    });

    it('should not stage a file over the size limit', async () => {
      renderWithTheme(<AddDocumentModal {...createProps} />);

      const oversized = textFile('big.txt');
      Object.defineProperty(oversized, 'size', {
        value: NOTEBOOK_MAX_FILE_SIZE_BYTES + 1,
      });
      dropFiles([oversized]);

      await waitFor(() => {
        expect(
          screen.getByText('Upload error: File size exceeds 25 MB limit.'),
        ).toBeInTheDocument();
      });
      expect(screen.queryByText('big.txt')).not.toBeInTheDocument();
    });

    it('should reject a drop that exceeds the file cap', async () => {
      renderWithTheme(<AddDocumentModal {...createProps} />);

      dropFiles(
        Array.from({ length: NOTEBOOK_MAX_FILES + 1 }, (_, index) =>
          textFile(`file-${index}.txt`),
        ),
      );

      await waitFor(() => {
        expect(
          screen.getByText(
            `Upload error: Maximum of ${NOTEBOOK_MAX_FILES} files allowed.`,
          ),
        ).toBeInTheDocument();
      });
      expect(screen.queryByText('file-0.txt')).not.toBeInTheDocument();
    });

    it('should ignore a second drop of the same file name', async () => {
      renderWithTheme(<AddDocumentModal {...createProps} />);

      dropFiles([textFile('notes.txt')]);
      await waitFor(() => {
        expect(screen.getByText('notes.txt')).toBeInTheDocument();
      });

      dropFiles([textFile('notes.txt')]);

      await waitFor(() => {
        expect(screen.getAllByText('notes.txt')).toHaveLength(1);
        expect(
          screen.getByRole('button', { name: 'Create (1)' }),
        ).toBeInTheDocument();
      });
    });

    it('should omit a removed file from the create payload', async () => {
      renderWithTheme(<AddDocumentModal {...createProps} />);

      const kept = textFile('keep.txt');
      const removed = textFile('drop.txt');
      dropFiles([kept, removed]);

      await waitFor(() => {
        expect(
          screen.getByRole('button', { name: 'Create (2)' }),
        ).toBeInTheDocument();
      });

      fireEvent.click(screen.getByRole('button', { name: 'Remove drop.txt' }));
      fireEvent.click(screen.getByRole('button', { name: 'Create (1)' }));

      await waitFor(() => {
        expect(onCreate).toHaveBeenCalledWith({
          name: 'Untitled Notebook',
          files: [kept],
        });
      });
    });

    it('should keep staged files and the name when create fails', async () => {
      onCreate.mockRejectedValueOnce(new Error('create failed'));
      renderWithTheme(<AddDocumentModal {...createProps} />);

      fireEvent.change(nameField(), { target: { value: 'My Notebook' } });
      dropFiles([textFile('notes.txt')]);

      await waitFor(() => {
        expect(
          screen.getByRole('button', { name: 'Create (1)' }),
        ).toBeInTheDocument();
      });
      fireEvent.click(screen.getByRole('button', { name: 'Create (1)' }));

      await waitFor(() => {
        expect(
          screen.getByText('Failed to create notebook. Please try again.'),
        ).toBeInTheDocument();
      });
      expect(screen.getByText('notes.txt')).toBeInTheDocument();
      expect(nameField()).toHaveValue('My Notebook');
      expect(createProps.onClose).not.toHaveBeenCalled();
    });

    it('should clear the create error when the name changes', async () => {
      onCreate.mockRejectedValueOnce(new Error('create failed'));
      renderWithTheme(<AddDocumentModal {...createProps} />);

      fireEvent.click(screen.getByRole('button', { name: 'Create' }));
      await waitFor(() => {
        expect(
          screen.getByText('Failed to create notebook. Please try again.'),
        ).toBeInTheDocument();
      });

      fireEvent.change(nameField(), { target: { value: 'Retry name' } });

      expect(
        screen.queryByText('Failed to create notebook. Please try again.'),
      ).not.toBeInTheDocument();
    });

    it('should reset the name, files, and error when the modal is reopened', async () => {
      onCreate.mockRejectedValueOnce(new Error('create failed'));
      const { rerender } = renderWithTheme(
        <AddDocumentModal {...createProps} />,
      );

      fireEvent.change(nameField(), { target: { value: 'Temporary' } });
      dropFiles([textFile('notes.txt')]);
      await waitFor(() => {
        expect(screen.getByText('notes.txt')).toBeInTheDocument();
      });
      fireEvent.click(screen.getByRole('button', { name: 'Create (1)' }));
      await waitFor(() => {
        expect(
          screen.getByText('Failed to create notebook. Please try again.'),
        ).toBeInTheDocument();
      });

      rerender(<AddDocumentModal {...createProps} isOpen={false} />);
      rerender(<AddDocumentModal {...createProps} isOpen />);

      expect(nameField()).toHaveValue('Untitled Notebook');
      expect(screen.queryByText('notes.txt')).not.toBeInTheDocument();
      expect(
        screen.queryByText('Failed to create notebook. Please try again.'),
      ).not.toBeInTheDocument();
    });

    it('should open the file picker from the dropzone keyboard', () => {
      const clickSpy = jest.spyOn(HTMLInputElement.prototype, 'click');
      renderWithTheme(<AddDocumentModal {...createProps} />);

      const browse = screen.getByRole('button', {
        name: 'Drag and drop files here, or click to browse',
      });
      fireEvent.keyDown(browse, { key: 'Enter' });
      fireEvent.keyDown(browse, { key: ' ' });

      expect(clickSpy).toHaveBeenCalledTimes(2);
      clickSpy.mockRestore();
    });

    it('should move focus from the name field to the clear control', async () => {
      const user = userEvent.setup();
      renderWithTheme(<AddDocumentModal {...createProps} />);

      expect(nameField()).toHaveFocus();
      await user.tab();

      expect(
        screen.getByRole('button', { name: 'Clear notebook name' }),
      ).toHaveFocus();
    });

    const tabTo = async (
      user: ReturnType<typeof userEvent.setup>,
      target: HTMLElement,
    ) => {
      for (
        let step = 0;
        step < 8 && document.activeElement !== target;
        step++
      ) {
        await user.tab();
      }
      expect(target).toHaveFocus();
    };

    it('should create when the Create button is activated from the keyboard', async () => {
      const user = userEvent.setup();
      renderWithTheme(<AddDocumentModal {...createProps} />);

      await user.clear(nameField());
      await user.type(nameField(), 'Keyboard Notebook');
      await tabTo(user, screen.getByRole('button', { name: 'Create' }));
      await user.keyboard('{Enter}');

      await waitFor(() => {
        expect(onCreate).toHaveBeenCalledWith({
          name: 'Keyboard Notebook',
          files: [],
        });
      });
    });

    it('should cancel when the Cancel button is activated from the keyboard', async () => {
      const user = userEvent.setup();
      renderWithTheme(<AddDocumentModal {...createProps} />);

      await tabTo(user, screen.getByRole('button', { name: 'Cancel' }));
      await user.keyboard(' ');

      expect(onCreate).not.toHaveBeenCalled();
      expect(createProps.onClose).toHaveBeenCalled();
    });
  });
});
