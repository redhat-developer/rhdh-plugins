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

import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { Breadcrumbs, Content, Link, Page } from '@backstage/core-components';
import { useRouteRef } from '@backstage/core-plugin-api';
import { Box } from '@backstage/ui';

import { useTranslation } from '../../hooks/useTranslation';
import { orchestratorRootRouteRef } from '../../routes';
import type { AppliedBuilderSession } from './applyEditedWorkflowFiles';
import { EditWorkflowFilesDialog } from './EditWorkflowFilesDialog';
import {
  createStarterWorkflowFiles,
  DEFAULT_BUILDER_IDENTITY,
  slugifyWorkflowId,
} from './starterFiles';
import { createDefaultStartStep } from './steps';
import {
  DEFAULT_BUILDER_ADVANCED_SETTINGS,
  DEFAULT_BUILDER_CATALOG,
  DEFAULT_BUILDER_OUTPUT_SCHEMA,
  type WorkflowBuilderAdvancedSettings,
  type WorkflowBuilderCatalog,
  type WorkflowBuilderFiles,
  type WorkflowBuilderFunction,
  type WorkflowBuilderIdentity,
  type WorkflowBuilderOutputSchema,
  type WorkflowBuilderQuestion,
  type WorkflowBuilderQuestionStep,
  type WorkflowBuilderStep,
} from './types';
import { UnsavedChangesDialog } from './UnsavedChangesDialog';
import { WorkflowBuilderCanvas } from './WorkflowBuilderCanvas';
import { WorkflowBuilderHeader } from './WorkflowBuilderHeader';
import styles from './WorkflowBuilderPage.module.css';
import {
  SIDE_PANEL_DEFAULT_WIDTH,
  WorkflowBuilderSidePanel,
} from './WorkflowBuilderSidePanel';

const DEFAULT_QUESTION_STEPS: WorkflowBuilderQuestionStep[] = [
  { id: 'step-1', name: 'Step 1' },
];

/**
 * Workflow Builder — start-from-scratch + SW 0.8 canvas authoring.
 * Unsaved changes are gated via Close + browser beforeunload, and by
 * intercepting same-origin in-app link clicks while the session is dirty.
 */
export const WorkflowBuilderPage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const orchestratorLink = useRouteRef(orchestratorRootRouteRef);

  const [identity, setIdentity] = useState<WorkflowBuilderIdentity>(
    DEFAULT_BUILDER_IDENTITY,
  );
  const [steps, setSteps] = useState<WorkflowBuilderStep[]>(() => [
    createDefaultStartStep(),
  ]);
  const [catalog, setCatalog] = useState<WorkflowBuilderCatalog>(
    DEFAULT_BUILDER_CATALOG,
  );
  const [questions, setQuestions] = useState<WorkflowBuilderQuestion[]>([]);
  const [questionSteps, setQuestionSteps] = useState<
    WorkflowBuilderQuestionStep[]
  >(DEFAULT_QUESTION_STEPS);
  const [builderFunctions, setBuilderFunctions] = useState<
    WorkflowBuilderFunction[]
  >([]);
  const [advancedSettings, setAdvancedSettings] =
    useState<WorkflowBuilderAdvancedSettings>(
      DEFAULT_BUILDER_ADVANCED_SETTINGS,
    );
  const [outputSchema, setOutputSchema] = useState<WorkflowBuilderOutputSchema>(
    DEFAULT_BUILDER_OUTPUT_SCHEMA,
  );
  const [selectedStepId, setSelectedStepId] = useState<string | null>(null);
  const [files, setFiles] = useState<WorkflowBuilderFiles>(() =>
    createStarterWorkflowFiles({
      identity: DEFAULT_BUILDER_IDENTITY,
      steps: [createDefaultStartStep()],
    }),
  );
  const [dirty, setDirty] = useState(true);
  const [leaveDialogOpen, setLeaveDialogOpen] = useState(false);
  const [editFilesOpen, setEditFilesOpen] = useState(false);
  const [sidePanelWidth, setSidePanelWidth] = useState(
    SIDE_PANEL_DEFAULT_WIDTH,
  );
  const pendingHrefRef = useRef<string | null>(null);
  // Slug comparison alone can't survive an empty intermediate name; track
  // whether the user has manually edited workflowId instead.
  const autoSyncWorkflowIdRef = useRef(true);
  const sessionRef = useRef({
    identity,
    steps,
    catalog,
    questions,
    questionSteps,
    functions: builderFunctions,
    advancedSettings,
    outputSchema,
  });
  sessionRef.current = {
    identity,
    steps,
    catalog,
    questions,
    questionSteps,
    functions: builderFunctions,
    advancedSettings,
    outputSchema,
  };

  const rebuildFiles = useCallback(
    (
      patch: Partial<{
        identity: WorkflowBuilderIdentity;
        steps: WorkflowBuilderStep[];
        catalog: WorkflowBuilderCatalog;
        questions: WorkflowBuilderQuestion[];
        questionSteps: WorkflowBuilderQuestionStep[];
        functions: WorkflowBuilderFunction[];
        advancedSettings: WorkflowBuilderAdvancedSettings;
        outputSchema: WorkflowBuilderOutputSchema;
      }> = {},
    ) => {
      // Keep sessionRef in sync so back-to-back rebuilds in the same tick
      // (e.g. create function + bind functionRef) compose instead of clobbering.
      const next = { ...sessionRef.current, ...patch };
      sessionRef.current = next;
      setFiles(
        createStarterWorkflowFiles({
          identity: next.identity,
          steps: next.steps,
          catalog: next.catalog,
          questions: next.questions,
          questionSteps: next.questionSteps,
          functions: next.functions,
          advancedSettings: next.advancedSettings,
          outputSchema: next.outputSchema,
        }),
      );
      setDirty(true);
    },
    [],
  );

  const pageTitle = identity.name || t('builder.page.defaultTitle');

  const handleIdentityChange = useCallback(
    (next: WorkflowBuilderIdentity) => {
      setIdentity(current => {
        const nameChanged = next.name !== current.name;
        const workflowIdEdited =
          next.workflowId !== current.workflowId && !nameChanged;

        if (workflowIdEdited) {
          const nextSlug = slugifyWorkflowId(next.name);
          autoSyncWorkflowIdRef.current =
            nextSlug !== '' && next.workflowId === nextSlug;
        }

        const resolved: WorkflowBuilderIdentity =
          nameChanged && autoSyncWorkflowIdRef.current
            ? {
                ...next,
                workflowId: slugifyWorkflowId(next.name) || current.workflowId,
              }
            : next;
        rebuildFiles({ identity: resolved });
        return resolved;
      });
    },
    [rebuildFiles],
  );

  const handleStepsChange = useCallback(
    (nextSteps: WorkflowBuilderStep[]) => {
      setSteps(nextSteps);
      rebuildFiles({ steps: nextSteps });
    },
    [rebuildFiles],
  );

  const handleCatalogChange = useCallback(
    (next: WorkflowBuilderCatalog) => {
      setCatalog(next);
      rebuildFiles({ catalog: next });
    },
    [rebuildFiles],
  );

  const handleQuestionsChange = useCallback(
    (next: WorkflowBuilderQuestion[]) => {
      setQuestions(next);
      rebuildFiles({ questions: next });
    },
    [rebuildFiles],
  );

  const handleQuestionStepsChange = useCallback(
    (next: WorkflowBuilderQuestionStep[]) => {
      setQuestionSteps(next);
      rebuildFiles({ questionSteps: next });
    },
    [rebuildFiles],
  );

  const handleFunctionsChange = useCallback(
    (next: WorkflowBuilderFunction[]) => {
      setBuilderFunctions(next);
      rebuildFiles({ functions: next });
    },
    [rebuildFiles],
  );

  const handleAdvancedSettingsChange = useCallback(
    (next: WorkflowBuilderAdvancedSettings) => {
      setAdvancedSettings(next);
      rebuildFiles({ advancedSettings: next });
    },
    [rebuildFiles],
  );

  const handleOutputSchemaChange = useCallback(
    (next: WorkflowBuilderOutputSchema) => {
      setOutputSchema(next);
      rebuildFiles({ outputSchema: next });
    },
    [rebuildFiles],
  );

  /**
   * Apply edited file drafts to the open session. Stores exact draft text
   * (comments preserved) and does not call rebuildFiles.
   */
  const handleApplyEditedFiles = useCallback(
    (nextFiles: WorkflowBuilderFiles, session: AppliedBuilderSession) => {
      setIdentity(session.identity);
      setSteps(session.steps);
      setCatalog(session.catalog);
      setQuestions(session.questions);
      setQuestionSteps(session.questionSteps);
      setBuilderFunctions(session.functions);
      setAdvancedSettings(session.advancedSettings);
      setOutputSchema(session.outputSchema);
      sessionRef.current = {
        identity: session.identity,
        steps: session.steps,
        catalog: session.catalog,
        questions: session.questions,
        questionSteps: session.questionSteps,
        functions: session.functions,
        advancedSettings: session.advancedSettings,
        outputSchema: session.outputSchema,
      };
      setSelectedStepId(current =>
        current && session.steps.some(step => step.id === current)
          ? current
          : null,
      );
      setFiles(nextFiles);
      setDirty(true);
      setEditFilesOpen(false);
    },
    [],
  );

  useEffect(() => {
    if (!dirty) {
      return undefined;
    }
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      // Still required for a reliable cross-browser unload prompt.
      event.returnValue = ''; // NOSONAR
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [dirty]);

  useEffect(() => {
    if (!dirty) {
      return undefined;
    }
    const onDocumentClick = (event: MouseEvent) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }
      const target = event.target as HTMLElement | null;
      const anchor = target?.closest?.('a[href]') as HTMLAnchorElement | null;
      if (!anchor?.href) {
        return;
      }
      const url = new URL(anchor.href, window.location.href);
      if (url.origin !== window.location.origin) {
        return;
      }
      if (
        url.pathname === window.location.pathname &&
        url.search === window.location.search
      ) {
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      pendingHrefRef.current = `${url.pathname}${url.search}${url.hash}`;
      setLeaveDialogOpen(true);
    };
    document.addEventListener('click', onDocumentClick, true);
    return () => document.removeEventListener('click', onDocumentClick, true);
  }, [dirty]);

  const confirmLeave = useCallback(() => {
    const pendingHref = pendingHrefRef.current;
    pendingHrefRef.current = null;
    setDirty(false);
    setLeaveDialogOpen(false);
    navigate(pendingHref ?? orchestratorLink());
  }, [navigate, orchestratorLink]);

  const cancelLeave = useCallback(() => {
    pendingHrefRef.current = null;
    setLeaveDialogOpen(false);
  }, []);

  const requestClose = useCallback(() => {
    if (dirty) {
      pendingHrefRef.current = orchestratorLink();
      setLeaveDialogOpen(true);
      return;
    }
    navigate(orchestratorLink());
  }, [dirty, navigate, orchestratorLink]);

  return (
    <Page themeId="tool">
      <Content noPadding>
        <div className={styles.page} data-testid="workflow-builder-page">
          <div className={styles.headerRegion}>
            <Box p="4" pb="2">
              <Breadcrumbs>
                <Link to={orchestratorLink()}>{t('page.title')}</Link>
                <span style={{ fontStyle: 'normal' }}>{pageTitle}</span>
              </Breadcrumbs>
            </Box>

            <WorkflowBuilderHeader
              identity={identity}
              onIdentityChange={handleIdentityChange}
              onEditFiles={() => setEditFilesOpen(true)}
              onClose={requestClose}
            />
          </div>

          <div className={styles.body}>
            <WorkflowBuilderCanvas
              steps={steps}
              onStepsChange={handleStepsChange}
              selectedStepId={selectedStepId}
              onSelectedStepIdChange={setSelectedStepId}
            />
            <WorkflowBuilderSidePanel
              identity={identity}
              onIdentityChange={handleIdentityChange}
              catalog={catalog}
              onCatalogChange={handleCatalogChange}
              steps={steps}
              onStepsChange={handleStepsChange}
              selectedStepId={selectedStepId}
              onSelectedStepIdChange={setSelectedStepId}
              questions={questions}
              questionSteps={questionSteps}
              onQuestionsChange={handleQuestionsChange}
              onQuestionStepsChange={handleQuestionStepsChange}
              functions={builderFunctions}
              onFunctionsChange={handleFunctionsChange}
              outputSchema={outputSchema}
              onOutputSchemaChange={handleOutputSchemaChange}
              advancedSettings={advancedSettings}
              onAdvancedSettingsChange={handleAdvancedSettingsChange}
              width={sidePanelWidth}
              onWidthChange={setSidePanelWidth}
            />
          </div>
        </div>
      </Content>

      <EditWorkflowFilesDialog
        open={editFilesOpen}
        files={files}
        workflowId={identity.workflowId}
        onClose={() => setEditFilesOpen(false)}
        onApply={handleApplyEditedFiles}
      />

      <UnsavedChangesDialog
        open={leaveDialogOpen}
        onCancel={cancelLeave}
        onConfirmDiscard={confirmLeave}
      />
    </Page>
  );
};
