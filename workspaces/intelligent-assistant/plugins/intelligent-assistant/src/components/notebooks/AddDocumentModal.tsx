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
  KeyboardEvent,
  MouseEvent,
  useContext,
  useEffect,
  useState,
} from 'react';
import { FileRejection } from 'react-dropzone';

import CancelOutlinedIcon from '@mui/icons-material/CancelOutlined';
import CloseIcon from '@mui/icons-material/Close';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import IconButton from '@mui/material/IconButton';
import { styled } from '@mui/material/styles';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import {
  Alert,
  MultipleFileUpload,
  MultipleFileUploadContext,
  MultipleFileUploadMain,
  Tooltip,
} from '@patternfly/react-core';
import { UploadIcon } from '@patternfly/react-icons';

import {
  NOTEBOOK_EXTENSION_TO_FILE_TYPE,
  NOTEBOOK_MAX_FILES,
  NOTEBOOK_MAX_TITLE_LENGTH,
  UNTITLED_NOTEBOOK_NAME,
} from '../../const';
import { useUploadDocument } from '../../hooks/notebooks/useUploadDocument';
import { useTranslation } from '../../hooks/useTranslation';
import { runFileUploads } from '../../utils/notebook-upload-runner';
import {
  getNotebookAcceptedFileTypes,
  validateFiles,
} from '../../utils/notebook-upload-utils';
import { getScopedDialogProps } from '../../utils/scoped-dialog-utils';
import { FileListItem } from './FileListItem';
import {
  notebookDialogActionsSx,
  notebookDialogCloseButtonSx,
  notebookDialogContentSx,
  notebookDialogPaperSx,
  notebookDialogTitleSx,
  notebookDialogTitleTextSx,
  optionalStyle,
} from './notebookDialogStyles';

const UNIQUE_FILE_TYPE_LABELS = [
  ...new Set(Object.values(NOTEBOOK_EXTENSION_TO_FILE_TYPE)),
].map(t => t.toUpperCase());

const ErrorAlert = styled(Alert)(({ theme }) => ({
  marginBottom: theme.spacing(2),
  '--pf-v6-c-alert--PaddingBlockEnd': '0',
  '& .pf-v6-c-alert__title': {
    marginBlockStart: 0,
  },
}));

const Dropzone = styled('div', {
  shouldForwardProp: prop => prop !== 'isDropzoneDisabled',
})<{ isDropzoneDisabled?: boolean }>(({ theme, isDropzoneDisabled }) => ({
  borderColor: 'var(--pf-t--global--border--color--brand--default)',
  borderWidth: 2,
  borderStyle: 'dashed',
  borderRadius: theme.spacing(1),
  transition: 'background-color 0.2s ease',
  cursor: isDropzoneDisabled ? 'default' : 'pointer',
  ...(isDropzoneDisabled
    ? {
        opacity: 0.5,
        pointerEvents: 'none',
        '&:hover': {
          backgroundColor: 'transparent',
        },
      }
    : {
        '&:hover': {
          backgroundColor:
            'color-mix(in srgb, var(--pf-t--global--color--brand--default) 10%, transparent)',
        },
      }),
  '& .pf-v6-c-multiple-file-upload__main': {
    border: 'none',
    paddingBottom: 0,
  },
  '& .pf-v6-c-multiple-file-upload__title-icon': {
    fontSize: '2rem',
  },
}));

const DropzoneClickAreaRoot = styled('div')(({ theme }) => ({
  display: 'block',
  padding: theme.spacing(2),
  cursor: 'pointer',
  '&[aria-disabled="true"]': {
    cursor: 'default',
  },
}));

const StyledUploadIcon = styled(UploadIcon)({
  color: 'var(--pf-t--global--icon--color--brand--default)',
});

const FileTypeChip = styled('span')(({ theme }) => ({
  display: 'inline-block',
  padding: '2px 10px',
  borderRadius: 12,
  fontSize: '0.75rem',
  fontWeight: 500,
  backgroundColor:
    theme.palette.mode === 'dark'
      ? 'rgba(255, 255, 255, 0.1)'
      : 'rgba(0, 0, 0, 0.08)',
  color: theme.palette.text.secondary,
}));

const DropzoneClickArea = ({
  children,
  isDisabled,
  ariaLabel,
}: {
  children: React.ReactNode;
  isDisabled?: boolean;
  ariaLabel?: string;
}) => {
  const { open } = useContext(MultipleFileUploadContext);
  const openFilePicker = (event: MouseEvent | KeyboardEvent) => {
    event.stopPropagation();
    open();
  };
  return (
    <DropzoneClickAreaRoot
      role="button"
      aria-label={ariaLabel}
      aria-disabled={isDisabled}
      tabIndex={isDisabled ? -1 : 0}
      onClick={isDisabled ? undefined : openFilePicker}
      onKeyDown={
        isDisabled
          ? undefined
          : e => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                openFilePicker(e);
              }
            }
      }
    >
      {children}
    </DropzoneClickAreaRoot>
  );
};

export type CreateNotebookPayload = {
  name: string;
  files: File[];
};

type AddDocumentModalSharedProps = {
  isOpen: boolean;
  onClose: () => void;
  isCompact?: boolean;
};

type AddDocumentModalUploadProps = AddDocumentModalSharedProps & {
  mode?: 'upload';
  sessionId: string;
  existingDocumentNames: string[];
  hasUploadsInProgress?: boolean;
  onFilesUploading?: (files: File[]) => void;
  onUploadStarted?: (info: { fileName: string; documentId: string }) => void;
  onUploadFailed?: (fileName: string) => void;
  onDuplicatesFound?: (duplicateFiles: File[], allFiles: File[]) => void;
  filesToAdd?: File[];
  onFilesAdded?: () => void;
};

type AddDocumentModalCreateProps = AddDocumentModalSharedProps & {
  mode: 'create';
  onCreate: (payload: CreateNotebookPayload) => void | Promise<void>;
};

export type AddDocumentModalProps =
  AddDocumentModalUploadProps | AddDocumentModalCreateProps;

export const AddDocumentModal = (props: AddDocumentModalProps) => {
  const { isOpen, onClose, isCompact = false } = props;
  const isCreateMode = props.mode === 'create';
  const sessionId = isCreateMode ? '' : props.sessionId;
  const existingDocumentNames = isCreateMode ? [] : props.existingDocumentNames;
  const hasUploadsInProgress = isCreateMode
    ? undefined
    : props.hasUploadsInProgress;
  const onFilesUploading = isCreateMode ? undefined : props.onFilesUploading;
  const onUploadStarted = isCreateMode ? undefined : props.onUploadStarted;
  const onUploadFailed = isCreateMode ? undefined : props.onUploadFailed;
  const onDuplicatesFound = isCreateMode ? undefined : props.onDuplicatesFound;
  const filesToAdd = isCreateMode ? undefined : props.filesToAdd;
  const onFilesAdded = isCreateMode ? undefined : props.onFilesAdded;
  const onCreate = isCreateMode ? props.onCreate : undefined;

  const { t } = useTranslation();
  const uploadMutation = useUploadDocument();
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [notebookName, setNotebookName] = useState(UNTITLED_NOTEBOOK_NAME);
  const [isCreating, setIsCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const totalExistingAndSelected =
    existingDocumentNames.length + selectedFiles.length;
  const remainingSlots = NOTEBOOK_MAX_FILES - totalExistingAndSelected;
  const trimmedName = notebookName.trim();
  const isCreateDisabled = trimmedName.length === 0 || isCreating;
  const titleId = isCreateMode
    ? 'create-notebook-modal-title'
    : 'add-document-modal-title';

  useEffect(() => {
    if (!isOpen) {
      setSelectedFiles([]);
      setValidationErrors([]);
      setNotebookName(UNTITLED_NOTEBOOK_NAME);
      setIsCreating(false);
      setCreateError(null);
    }
  }, [isOpen]);

  useEffect(() => {
    if (filesToAdd && filesToAdd.length > 0) {
      setSelectedFiles(prev => [...prev, ...filesToAdd]);
      onFilesAdded?.();
    }
  }, [filesToAdd, onFilesAdded]);

  const handleFileDrop = (_event: unknown, files: File[]) => {
    if (isCreating) return;
    setValidationErrors([]);

    const { valid, errors } = validateFiles(files, totalExistingAndSelected);

    if (errors.length > 0) {
      setValidationErrors(errors);
      return;
    }

    if (valid.length === 0) return;

    const alreadySelectedNames = new Set(selectedFiles.map(f => f.name));
    const newFiles = valid.filter(f => !alreadySelectedNames.has(f.name));

    if (newFiles.length > 0) {
      setSelectedFiles(prev => [...prev, ...newFiles]);
    }
  };

  const handleRemoveFile = (index: number) => {
    if (isCreating) return;
    setSelectedFiles(prev => prev.filter((_, i) => i !== index));
  };

  const handleAddFiles = () => {
    if (selectedFiles.length === 0 || !sessionId) return;

    const duplicateFiles = selectedFiles.filter(f =>
      existingDocumentNames.includes(f.name),
    );

    if (duplicateFiles.length > 0) {
      onDuplicatesFound?.(duplicateFiles, selectedFiles);
      return;
    }

    runFileUploads(uploadMutation, sessionId, selectedFiles, {
      onUploading: onFilesUploading,
      onStarted: onUploadStarted,
      onFailed: onUploadFailed,
    });

    setSelectedFiles([]);
    setValidationErrors([]);
    onClose();
  };

  const handleCreate = async () => {
    if (!isCreateMode || isCreateDisabled || !onCreate) return;

    setIsCreating(true);
    setCreateError(null);

    try {
      await onCreate({ name: trimmedName, files: selectedFiles });
      setSelectedFiles([]);
      setValidationErrors([]);
      setNotebookName(UNTITLED_NOTEBOOK_NAME);
      onClose();
    } catch {
      setCreateError(t('notebook.create.error.generic'));
    } finally {
      setIsCreating(false);
    }
  };

  const handleDropRejected = (rejections: FileRejection[]) => {
    const hasInvalidType = rejections.some(r =>
      r.errors.some(e => e.code === 'file-invalid-type'),
    );
    if (hasInvalidType) {
      setValidationErrors(['notebook.upload.error.unsupportedType']);
    }
  };

  const handleClose = () => {
    if (isCreating) return;
    setSelectedFiles([]);
    setValidationErrors([]);
    setNotebookName(UNTITLED_NOTEBOOK_NAME);
    setCreateError(null);
    onClose();
  };

  const handleNameChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const next = event.target.value;
    if (next.length <= NOTEBOOK_MAX_TITLE_LENGTH) {
      setNotebookName(next);
      if (createError) {
        setCreateError(null);
      }
    }
  };

  const scopedProps = getScopedDialogProps(isCompact);
  const maxSelectable = NOTEBOOK_MAX_FILES - existingDocumentNames.length;

  return (
    <Dialog
      open={isOpen}
      onClose={(_event, reason) => {
        if (
          isCreating &&
          (reason === 'backdropClick' || reason === 'escapeKeyDown')
        ) {
          return;
        }
        handleClose();
      }}
      aria-labelledby={titleId}
      {...scopedProps}
      PaperProps={{
        ...scopedProps.PaperProps,
        sx: [
          notebookDialogPaperSx(isCompact),
          optionalStyle(scopedProps.PaperProps?.sx),
        ],
      }}
    >
      {/* DialogTitle owns aria-labelledby id; do not also set it on Typography. */}
      <DialogTitle component="div" sx={notebookDialogTitleSx(isCompact)}>
        <Typography component="h2" sx={notebookDialogTitleTextSx(isCompact)}>
          {isCreateMode
            ? t('notebook.create.modal.title')
            : t('notebook.upload.modal.title')}
          {!isCreateMode &&
            selectedFiles.length > 0 &&
            ` (${selectedFiles.length}/${maxSelectable})`}
        </Typography>
        <IconButton
          aria-label={t('common.close')}
          onClick={handleClose}
          sx={notebookDialogCloseButtonSx}
          size="small"
          disabled={isCreating}
        >
          <CloseIcon />
        </IconButton>
      </DialogTitle>

      <DialogContent sx={notebookDialogContentSx(isCompact)}>
        {isCreateMode && (
          <TextField
            id="create-notebook-name-input"
            label={t('notebook.create.modal.nameLabel')}
            onChange={handleNameChange}
            fullWidth
            value={notebookName}
            sx={{ mt: 1, mb: 2 }}
            variant="outlined"
            required
            disabled={isCreating}
            inputProps={{
              maxLength: NOTEBOOK_MAX_TITLE_LENGTH,
              'aria-required': true,
            }}
            InputProps={{
              autoFocus: true,
              endAdornment: (
                <IconButton
                  aria-label={t('notebook.create.modal.clearName')}
                  onClick={() => {
                    setNotebookName('');
                    setCreateError(null);
                  }}
                  edge="end"
                  size="small"
                  disabled={isCreating}
                >
                  <CancelOutlinedIcon />
                </IconButton>
              ),
            }}
          />
        )}

        {createError && (
          <ErrorAlert variant="danger" isInline title={createError} />
        )}

        {validationErrors.length > 0 && (
          <ErrorAlert
            variant="danger"
            isInline
            title={validationErrors
              .map(errorKey => {
                const message = (t as Function)(errorKey) as string;
                return errorKey === 'notebook.upload.error.tooManyFiles'
                  ? message.replace('{{max}}', String(NOTEBOOK_MAX_FILES))
                  : message;
              })
              .join('\n')}
          />
        )}

        {hasUploadsInProgress && (
          <ErrorAlert
            variant="info"
            isInline
            title={t('notebook.view.documents.uploadsInProgress')}
          />
        )}

        {(() => {
          const isDropzoneDisabled = remainingSlots <= 0 || isCreating;
          const dropzoneContent = (
            <Dropzone isDropzoneDisabled={isDropzoneDisabled}>
              <MultipleFileUpload
                dropzoneProps={{
                  accept: getNotebookAcceptedFileTypes(),
                  onDropRejected: handleDropRejected,
                  disabled: isDropzoneDisabled,
                  noClick: true,
                }}
                onFileDrop={handleFileDrop}
              >
                <DropzoneClickArea
                  isDisabled={isDropzoneDisabled}
                  ariaLabel={t('notebook.upload.modal.dragDropTitle')}
                >
                  <MultipleFileUploadMain
                    titleIcon={<StyledUploadIcon />}
                    titleText={t('notebook.upload.modal.dragDropTitle')}
                    isUploadButtonHidden
                  />
                  <Typography
                    sx={{
                      fontSize: '0.875rem',
                      color: 'text.secondary',
                      textAlign: 'center',
                      mt: 1,
                    }}
                  >
                    {t('notebook.upload.modal.supportedFormats')}
                  </Typography>
                  <Box
                    sx={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      gap: 0.75,
                      justifyContent: 'center',
                      mt: 0.5,
                    }}
                  >
                    {UNIQUE_FILE_TYPE_LABELS.map(label => (
                      <FileTypeChip key={label}>{label}</FileTypeChip>
                    ))}
                  </Box>
                  <Typography
                    sx={{
                      fontSize: '0.875rem',
                      color: 'text.secondary',
                      textAlign: 'center',
                      mt: 1,
                    }}
                  >
                    {t('notebook.upload.modal.maxFileSize')}
                  </Typography>
                </DropzoneClickArea>
              </MultipleFileUpload>
            </Dropzone>
          );

          return isDropzoneDisabled ? (
            <Tooltip
              content={t('notebook.view.documents.maxReached')}
              position="top"
            >
              <div>{dropzoneContent}</div>
            </Tooltip>
          ) : (
            dropzoneContent
          );
        })()}

        {selectedFiles.length > 0 && (
          <Box sx={{ mt: 2, maxHeight: 200, overflowY: 'auto' }}>
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                mb: 1,
              }}
            >
              <Typography
                sx={{ fontSize: '0.875rem', color: 'text.secondary' }}
              >
                {(t as Function)('notebook.upload.modal.selectedFiles', {
                  count: selectedFiles.length,
                  max: maxSelectable,
                })}
              </Typography>
            </Box>
            {selectedFiles.map((file, index) => (
              <FileListItem
                key={`${file.name}-${index}`}
                file={file}
                onRemove={() => handleRemoveFile(index)}
                removeAriaLabel={(t as Function)(
                  'notebook.upload.modal.removeFile',
                  {
                    fileName: file.name,
                  },
                )}
              />
            ))}
          </Box>
        )}
      </DialogContent>

      <DialogActions sx={notebookDialogActionsSx(isCompact)}>
        {isCreateMode ? (
          <Button
            onClick={handleCreate}
            sx={{ textTransform: 'none' }}
            variant="contained"
            color="primary"
            disabled={isCreateDisabled}
            startIcon={
              isCreating ? <CircularProgress size={16} color="inherit" /> : null
            }
          >
            {selectedFiles.length > 0
              ? (t as Function)('notebook.create.modal.createButtonWithCount', {
                  count: selectedFiles.length,
                })
              : t('notebook.create.modal.createButton')}
          </Button>
        ) : (
          <Button
            onClick={handleAddFiles}
            sx={{ textTransform: 'none' }}
            variant="contained"
            color="primary"
            disabled={selectedFiles.length === 0 || hasUploadsInProgress}
          >
            {selectedFiles.length > 0
              ? (t as Function)('notebook.upload.modal.addButton', {
                  count: selectedFiles.length,
                })
              : t('notebook.upload.modal.addButtonEmpty')}
          </Button>
        )}
        <Button
          onClick={handleClose}
          sx={{ textTransform: 'none' }}
          color="inherit"
          disabled={isCreating}
        >
          {t('common.cancel')}
        </Button>
      </DialogActions>
    </Dialog>
  );
};
