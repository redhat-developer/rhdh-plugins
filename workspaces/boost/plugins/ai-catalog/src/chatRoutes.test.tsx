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

import { renderTestApp } from '@backstage/frontend-test-utils';
import { usePermission } from '@backstage/plugin-permission-react';
import { fireEvent, screen } from '@testing-library/react';

import aiCatalogPlugin from './index';
import { ChatLaunchAction } from './components/catalog/ChatLaunchAction';

jest.mock('@backstage/plugin-permission-react', () => ({
  ...jest.requireActual('@backstage/plugin-permission-react'),
  usePermission: jest.fn(),
}));

jest.mock('./pages/AiCatalogPage', () => ({
  AiCatalogPage: () => {
    const agent = {
      kind: 'AiResource',
      apiVersion: 'backstage.io/v1alpha1',
      metadata: { namespace: 'team', name: 'reviewer' },
      spec: { type: 'agent-rhdh-chat' },
    };
    return (
      <div>
        Browse resources
        <ChatLaunchAction entity={agent} />
        <ChatLaunchAction entity={agent} details />
      </div>
    );
  },
}));
jest.mock('./pages/AgentChatPage', () => ({
  AgentChatPage: () => <div>Chat screen</div>,
}));

function renderCatalog(path: string, enabled = false, allowed = true) {
  jest.mocked(usePermission).mockReturnValue({ allowed, loading: false });
  return renderTestApp({
    features: [aiCatalogPlugin],
    config: {
      app: {
        extensions: enabled
          ? [{ 'sub-page:ai-catalog/chat': { disabled: false } }]
          : [],
      },
    },
    initialRouteEntries: [path],
  });
}

it.each(['/ai-catalog', '/ai-catalog/chat'])(
  'keeps resources and hides chat by default at %s',
  async path => {
    renderCatalog(path);
    expect(await screen.findByText('Browse resources')).toBeInTheDocument();
    expect(screen.queryByText('Chat screen')).not.toBeInTheDocument();
    expect(
      screen.queryByRole('tab', { name: 'Chat with agent' }),
    ).not.toBeInTheDocument();
    expect(screen.queryByText('Chat with this agent')).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/More actions/)).not.toBeInTheDocument();
  },
);

function expectActivePanel(tabName: string, content: HTMLElement) {
  const tab = screen.getByRole('tab', { name: tabName, selected: true });
  const panel = screen.getByRole('tabpanel', { name: tabName });
  expect(tab).toHaveAttribute('aria-controls', panel.id);
  expect(panel).toContainElement(content);
}

it('opens resources first and links both actions to the same agent', async () => {
  renderCatalog('/ai-catalog', true);
  const link = await screen.findByRole('link', {
    name: 'Chat with this agent',
  });
  expectActivePanel('AI Resources', link);
  expect(link).toHaveAttribute(
    'href',
    '/ai-catalog/chat?agentRef=airesource%3Ateam%2Freviewer',
  );
  fireEvent.click(
    screen.getByRole('button', { name: 'More actions for reviewer' }),
  );
  fireEvent.click(await screen.findByRole('menuitem', { name: 'Use in Chat' }));
  expectActivePanel('Chat with agent', await screen.findByText('Chat screen'));
});

it('keeps the selected tab connected to its panel when switching from a chat link', async () => {
  renderCatalog('/ai-catalog/chat?agentRef=airesource%3Ateam%2Freviewer', true);
  expectActivePanel('Chat with agent', await screen.findByText('Chat screen'));
  fireEvent.click(screen.getByRole('tab', { name: 'AI Resources' }));
  expectActivePanel(
    'AI Resources',
    await screen.findByText('Browse resources'),
  );
});

it('omits launch actions for users without chat access', async () => {
  renderCatalog('/ai-catalog/resources', true, false);
  expect(await screen.findByText('Browse resources')).toBeInTheDocument();
  expect(screen.queryByText('Chat with this agent')).not.toBeInTheDocument();
  expect(screen.queryByLabelText(/More actions/)).not.toBeInTheDocument();
});
