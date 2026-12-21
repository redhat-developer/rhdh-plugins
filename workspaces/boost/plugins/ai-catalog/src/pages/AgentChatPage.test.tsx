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

import { discoveryApiRef, fetchApiRef } from '@backstage/core-plugin-api';
import { catalogApiRef } from '@backstage/plugin-catalog-react';
import { usePermission } from '@backstage/plugin-permission-react';
import { renderInTestApp, TestApiProvider } from '@backstage/test-utils';
import { fireEvent, screen } from '@testing-library/react';

import { AgentChatPage } from './AgentChatPage';

jest.mock('@backstage/plugin-permission-react', () => ({
  ...jest.requireActual('@backstage/plugin-permission-react'),
  usePermission: jest.fn(),
}));

const legal = {
  kind: 'AiResource',
  apiVersion: 'backstage.io/v1alpha1',
  metadata: { name: 'legal', title: 'Legal', description: 'Reviews licenses' },
  spec: {
    type: 'agent-rhdh-chat',
    inferenceProvider: { name: 'provider', model: 'reviewer' },
  },
};

async function setup({
  allowed = true,
  agentRef = '',
  entities = [legal],
} = {}) {
  const getEntities = jest.fn().mockResolvedValue({ items: entities });
  const fetch = jest.fn();
  jest.mocked(usePermission).mockReturnValue({ allowed, loading: false });
  await renderInTestApp(
    <TestApiProvider
      apis={[
        [catalogApiRef, { getEntities }],
        [discoveryApiRef, { getBaseUrl: async () => '/api/agentic-chat' }],
        [fetchApiRef, { fetch }],
      ]}
    >
      <AgentChatPage simulateResponses />
    </TestApiProvider>,
    {
      routeEntries: [
        agentRef ? `/?agentRef=${encodeURIComponent(agentRef)}` : '/',
      ],
    },
  );
  return { fetch, getEntities };
}

it('checks access before fetching agents or allowing a run', async () => {
  const { fetch, getEntities } = await setup({ allowed: false });
  expect(await screen.findByText(/You do not have access/)).toBeInTheDocument();
  expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  expect(getEntities).not.toHaveBeenCalled();
  expect(fetch).not.toHaveBeenCalled();
});

it('filters saved conversations by title and opens the matching transcript', async () => {
  const { fetch } = await setup();
  fetch.mockResolvedValueOnce(
    new Response(
      JSON.stringify({
        conversations: [
          { conversation_id: 'one', topic_summary: 'Release checklist' },
          { conversation_id: 'two', topic_summary: 'License review' },
        ],
      }),
    ),
  );
  fireEvent.click(screen.getByRole('button', { name: 'Open history' }));
  expect(await screen.findByText('Release checklist')).toBeInTheDocument();
  const search = screen.getByLabelText('Search chat history');
  fireEvent.change(search, { target: { value: 'nothing' } });
  expect(
    await screen.findByText('No conversations match your search'),
  ).toBeInTheDocument();
  fireEvent.change(search, { target: { value: 'LICENSE' } });
  expect(screen.queryByText('Release checklist')).not.toBeInTheDocument();
  fetch.mockResolvedValueOnce(
    new Response(
      JSON.stringify({
        conversation_id: 'two',
        chat_history: [
          { messages: [{ type: 'user', content: 'Can I use this license?' }] },
        ],
      }),
    ),
  );
  fireEvent.click(await screen.findByText('License review'));
  expect(
    await screen.findByText('Can I use this license?'),
  ).toBeInTheDocument();
});

it('shows the error without discarding an interrupted answer', async () => {
  const { fetch } = await setup({ agentRef: 'airesource:default/legal' });
  await screen.findByText('Reviews licenses');
  const event = {
    event: 'response.delta',
    data: {
      workflow_id: 'abc',
      output_key: 'result',
      attempt: 1,
      delta: 'Partial answer',
    },
  };
  fetch.mockResolvedValue(
    new Response(`data: ${JSON.stringify(event)}\n\n`, {
      headers: { 'Content-Type': 'text/event-stream' },
    }),
  );
  fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Help' } });
  fireEvent.click(screen.getByRole('button', { name: 'Send' }));
  expect(
    await screen.findByText(/Could not complete the response/),
  ).toBeInTheDocument();
  expect(await screen.findByText('Partial answer')).toBeInTheDocument();
  expect(screen.queryByText(/Simulated response/)).not.toBeInTheDocument();
});

it('only allows chat agents and a nonblank message on direct entry', async () => {
  await setup({
    entities: [
      legal,
      {
        ...legal,
        metadata: { ...legal.metadata, title: 'Other' },
        spec: { ...legal.spec, type: 'agent' },
      },
    ],
  });
  const send = screen.getByRole('button', { name: 'Send' });
  const prompt = screen.getByRole('textbox', { name: 'Ask a question' });
  fireEvent.change(prompt, { target: { value: 'Review this' } });
  expect(send).toBeDisabled();
  fireEvent.click(
    await screen.findByRole('button', { name: 'Select an agent' }),
  );
  expect(screen.queryByText('Other')).not.toBeInTheDocument();
  fireEvent.click(await screen.findByRole('menuitem', { name: /Legal/ }));
  expect(send).toBeEnabled();
  fireEvent.change(prompt, { target: { value: '  ' } });
  expect(send).toBeDisabled();
});

it('clears an unsent draft without fetching the agent list again', async () => {
  const { fetch, getEntities } = await setup();
  fireEvent.click(screen.getByRole('button', { name: 'Select an agent' }));
  fireEvent.click(await screen.findByRole('menuitem', { name: /Legal/ }));
  fireEvent.change(screen.getByRole('textbox', { name: 'Ask a question' }), {
    target: { value: 'Unsent request' },
  });
  expect(screen.getByRole('button', { name: 'Send' })).toBeEnabled();

  fireEvent.click(screen.getByRole('button', { name: 'New chat' }));

  expect(screen.getByRole('textbox', { name: 'Ask a question' })).toHaveValue(
    '',
  );
  expect(screen.getByRole('button', { name: 'Select an agent' })).toBeEnabled();
  expect(screen.getByRole('button', { name: 'Send' })).toBeDisabled();
  expect(getEntities).toHaveBeenCalledTimes(1);
  expect(fetch).not.toHaveBeenCalled();
});

it('preselects the linked agent, shows a labeled preview and starts a fresh chat', async () => {
  const { fetch } = await setup({ agentRef: 'airesource:default/legal' });
  expect(await screen.findByText('Reviews licenses')).toBeInTheDocument();
  fetch.mockResolvedValue(
    new Response(
      JSON.stringify({
        workflow_id: 'abc',
        preview_answer: '**Review** this license',
      }),
      { status: 202 },
    ),
  );
  fireEvent.change(screen.getByRole('textbox'), {
    target: { value: '  Help  ' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Send' }));
  expect(await screen.findByText(/Simulated response/)).toBeInTheDocument();
  expect(JSON.parse(fetch.mock.calls[0][1].body)).toEqual({
    agentRef: 'airesource:default/legal',
    query: 'Help',
    provider: 'provider',
    model: 'reviewer',
  });
  expect(
    await screen.findByRole(
      'button',
      { name: 'Copy answer' },
      { timeout: 3000 },
    ),
  ).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'New chat' }));
  expect(
    await screen.findByRole('button', { name: 'Select an agent' }),
  ).toBeInTheDocument();
  expect(screen.queryByText('Help')).not.toBeInTheDocument();
});

it('does not silently substitute another agent for an unavailable link', async () => {
  const { fetch } = await setup({ agentRef: 'airesource:default/removed' });
  expect(
    await screen.findByText(/This agent is unavailable/),
  ).toBeInTheDocument();
  fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Help' } });
  expect(screen.getByRole('button', { name: 'Send' })).toBeDisabled();
  expect(fetch).not.toHaveBeenCalled();

  fireEvent.click(screen.getByRole('button', { name: 'Select an agent' }));
  fireEvent.click(await screen.findByRole('menuitem', { name: /Legal/ }));
  expect(
    screen.queryByText(/This agent is unavailable/),
  ).not.toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Send' })).toBeEnabled();
});

it('shows acceptance without simulating a reply for a normal 202 receipt', async () => {
  const { fetch } = await setup({ agentRef: 'airesource:default/legal' });
  await screen.findByText('Reviews licenses');
  fetch.mockResolvedValueOnce(
    new Response(JSON.stringify({ workflow_id: 'abc' }), { status: 202 }),
  );
  fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Help' } });
  fireEvent.click(screen.getByRole('button', { name: 'Send' }));
  expect(await screen.findByText('Request accepted.')).toBeInTheDocument();
  expect(screen.queryByText(/Simulated response/)).not.toBeInTheDocument();
  expect(
    screen.queryByRole('button', { name: 'Copy answer' }),
  ).not.toBeInTheDocument();
});

it('keeps submission disabled when the linked agent has no model', async () => {
  const { fetch } = await setup({
    agentRef: 'airesource:default/legal',
    entities: [
      {
        ...legal,
        spec: {
          ...legal.spec,
          inferenceProvider: { name: 'provider', model: ' ' },
        },
      },
    ],
  });
  expect(
    await screen.findByText(/needs a configured model/),
  ).toBeInTheDocument();
  fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Help' } });
  expect(screen.getByRole('button', { name: 'Send' })).toBeDisabled();
  expect(fetch).not.toHaveBeenCalled();
});
