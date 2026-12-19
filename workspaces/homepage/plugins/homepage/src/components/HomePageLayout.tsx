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
  Content,
  EmptyState,
  Page,
  Progress,
} from '@backstage/core-components';
import { useMemo } from 'react';
import { useTranslation } from '../hooks/useTranslation';
import { useDefaultWidgets } from '../hooks/useDefaultWidgets';
import { HeaderProps, Header } from './Header';
import { ReadOnlyGridLayout } from './ReadOnlyGridLayout';
import { CustomizableGridLayout } from './CustomizableGridLayout';
import { HomePageCardConfig } from '../types';
import {
  applyDefaultWidgetsToNfsWidgets,
  getHomepageWidgetExtensionName,
} from './applyDefaultWidgets';
import {
  applyReadOnlyWidgetLayout,
  applyWidgetLayoutBreakpoints,
  WidgetLayoutConfig,
} from '../utils/widgetLayoutConfig';

/**
 * Props for the NFS home page layout component.
 */
export interface HomePageProps extends HeaderProps {
  widgets: HomePageCardConfig[];
  customizable?: boolean;
  /**
   * Layout config from `home-page-layout` `widgetLayout`.
   * On a read-only homepage, `props` are forwarded into each card.
   */
  widgetLayout?: WidgetLayoutConfig;
}

/**
 * NFS home page layout that renders widgets in a read-only or customizable grid.
 *
 * When `homepage.defaultWidgets` is available from the backend, applies the same
 * persona / RBAC filtering as the legacy homepage (`if` / `unless` / `tags`).
 */
export const HomePageLayout = ({
  widgets,
  customizable = true,
  widgetLayout,
}: HomePageProps) => {
  const { t } = useTranslation();
  const widgetRefs = useMemo(
    () =>
      customizable
        ? [
            ...new Set(
              widgets.map(getHomepageWidgetExtensionName).filter(Boolean),
            ),
          ]
        : undefined,
    [customizable, widgets],
  );
  const { defaultWidgets, unconfiguredRefs, loading } =
    useDefaultWidgets(widgetRefs);

  const pickerOnlyWidgets = useMemo(() => {
    const refs = new Set(unconfiguredRefs);
    return widgets.filter(widget =>
      refs.has(getHomepageWidgetExtensionName(widget)),
    );
  }, [widgets, unconfiguredRefs]);

  const visibleWidgets = useMemo(() => {
    const filtered = defaultWidgets
      ? applyDefaultWidgetsToNfsWidgets(widgets, defaultWidgets)
      : widgets;

    if (customizable) {
      return applyWidgetLayoutBreakpoints(filtered, widgetLayout);
    }

    return applyReadOnlyWidgetLayout(filtered, widgetLayout);
  }, [widgets, defaultWidgets, customizable, widgetLayout]);

  let content: React.ReactNode;
  if (loading) {
    content = <Progress />;
  } else if (visibleWidgets.length === 0 && pickerOnlyWidgets.length === 0) {
    content = <EmptyState title={t('homePage.empty')} missing="content" />;
  } else if (customizable) {
    content = (
      <CustomizableGridLayout
        homepageCards={visibleWidgets}
        pickerOnlyCards={pickerOnlyWidgets}
      />
    );
  } else {
    content = <ReadOnlyGridLayout homepageCards={visibleWidgets} />;
  }

  return (
    <Page themeId="home">
      <Header title={t('header.welcome')} />
      <Content>{content}</Content>
    </Page>
  );
};
