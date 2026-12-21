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

import { act, renderHook } from '@testing-library/react';

import type { ChatRunApi } from '../api/chatRunApi';
import { useChatRun } from './useChatRun';

function setup() {
  const runAgent: jest.MockedFunction<ChatRunApi> = jest.fn();
  const agent = {
    ref: 'airesource:default/legal',
    title: 'Legal',
    inference: { name: 'provider', model: 'reviewer' },
  };
  const hook = renderHook(() =>
    useChatRun({
      runAgent,
      agent,
      simulateResponses: false,
      openingHistory: false,
    }),
  );
  act(() => hook.result.current.setPrompt('Review this license'));
  return { ...hook, runAgent };
}

it('submits only one turn when two send events arrive before React renders', async () => {
  const { runAgent, result } = setup();
  runAgent.mockResolvedValue('submitted');

  await act(async () => {
    await Promise.all([result.current.send(), result.current.send()]);
  });

  expect(runAgent).toHaveBeenCalledTimes(1);
  expect(result.current.turns).toHaveLength(1);
  expect(result.current.turns[0].status).toBe('submitted');
  expect(result.current.busy).toBe(false);
  expect(result.current.prompt).toBe('');
});

it('cancels the outstanding request when leaving chat', () => {
  const { runAgent, result, unmount } = setup();
  runAgent.mockImplementation(() => new Promise(() => {}));
  act(() => {
    void result.current.send();
  });
  const { signal } = runAgent.mock.calls[0][1];
  expect(result.current.busy).toBe(true);
  expect(signal.aborted).toBe(false);

  unmount();

  expect(signal.aborted).toBe(true);
});
