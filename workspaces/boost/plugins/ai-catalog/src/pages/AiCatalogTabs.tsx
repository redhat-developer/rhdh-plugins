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

import type { ReactNode } from 'react';
import {
  PageLayout,
  pluginHeaderActionsApiRef,
  useApi,
  useAppLocation,
  useAppNavigate,
  useRouteRef,
} from '@backstage/frontend-plugin-api';
import { Tab, TabList, TabPanel, Tabs } from '@backstage/ui';

import { useTranslation } from '../hooks/useTranslation';
import { chatRouteRef, resourcesRouteRef, rootRouteRef } from '../routes';
import styles from './AiCatalogTabs.module.css';

// The stock PluginHeader renders a tab list without a corresponding panel.
// Keep Backstage in charge of routing and put its selected subpage in the panel.
export function AiCatalogTabs({
  children,
  icon,
}: {
  children: ReactNode;
  icon: JSX.Element;
}) {
  const { t } = useTranslation();
  const { pathname } = useAppLocation();
  const navigate = useAppNavigate();
  const root = useRouteRef(rootRouteRef)?.();
  const resources = useRouteRef(resourcesRouteRef)?.();
  const chat = useRouteRef(chatRouteRef)?.();
  const actions = useApi(pluginHeaderActionsApiRef);
  const title = t('catalog.page.title');
  const selected = pathname.replace(/\/$/, '') === chat ? 'chat' : 'resources';

  return (
    <div className={styles.layout}>
      <PageLayout
        title={title}
        titleLink={root}
        icon={icon}
        headerActions={actions.getPluginHeaderActions('ai-catalog')}
      >
        <Tabs
          selectedKey={selected}
          onSelectionChange={key => {
            const path = key === 'chat' ? chat : resources;
            if (path) navigate(path);
          }}
        >
          <TabList aria-label={title} className={styles.list}>
            <Tab id="resources">{t('chat.resourcesTab')}</Tab>
            <Tab id="chat">{t('chat.title')}</Tab>
          </TabList>
          <TabPanel key={selected} id={selected} className={styles.panel}>
            {children}
          </TabPanel>
        </Tabs>
      </PageLayout>
    </div>
  );
}
