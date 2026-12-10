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
  });
});
