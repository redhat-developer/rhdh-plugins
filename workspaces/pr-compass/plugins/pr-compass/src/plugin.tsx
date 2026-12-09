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

import type { CSSProperties } from 'react';
import {
  ApiBlueprint,
  PageBlueprint,
  PluginHeaderActionBlueprint,
  createApiFactory,
  createFrontendPlugin,
  discoveryApiRef,
  fetchApiRef,
} from '@backstage/frontend-plugin-api';
import { scmAuthApiRef } from '@backstage/integration-react';
import { ButtonIcon, Tooltip, TooltipTrigger } from '@backstage/ui';
import { RiGitPullRequestLine, RiQuestionLine } from '@remixicon/react';
import { PrCompassClient, prCompassApiRef } from './api/prCompassApi';

import { rootRouteRef } from './routes';
import styles from './components/PullRequests.module.css';

const page = PageBlueprint.make({
  params: {
    path: '/pr-compass',
    routeRef: rootRouteRef,
    title: 'PR Compass',
    icon: <RiGitPullRequestLine size="1em" />,
    loader: () =>
      import('./pages/PrCompassPage').then(m => <m.PrCompassPage />),
  },
});

const api = ApiBlueprint.make({
  params: defineParams =>
    defineParams(
      createApiFactory({
        api: prCompassApiRef,
        deps: {
          discoveryApi: discoveryApiRef,
          fetchApi: fetchApiRef,
          scmAuth: scmAuthApiRef,
        },
        factory: deps => new PrCompassClient(deps),
      }),
    ),
});

/** PR Compass page and API for the Backstage frontend system. @public */
export const prCompassPlugin = createFrontendPlugin({
  pluginId: 'pr-compass',
  info: { packageJson: () => import('../package.json') },
  extensions: [
    page,
    api,
    PluginHeaderActionBlueprint.make({
      name: 'about',
      params: {
        loader: async () => (
          <TooltipTrigger>
            <ButtonIcon
              aria-label="About PR Compass"
              className={styles.titleHelp}
              icon={<RiQuestionLine />}
              variant="tertiary"
              size="small"
            />
            <Tooltip
              placement="top"
              style={
                {
                  '--bui-bg-app': 'var(--bui-gray-1)',
                  '--bui-bg-neutral-1': 'var(--bui-gray-1)',
                  '--bui-border-1': 'var(--bui-gray-1)',
                  '--bui-fg-primary': 'var(--bui-gray-11)',
                  maxWidth: '15rem',
                  textAlign: 'left',
                } as CSSProperties
              }
            >
              PR Compass shows the pull requests that need your attention across
              your connected sources, ranked by status and waiting time.
            </Tooltip>
          </TooltipTrigger>
        ),
      },
    }),
  ],
  routes: { root: rootRouteRef },
});
