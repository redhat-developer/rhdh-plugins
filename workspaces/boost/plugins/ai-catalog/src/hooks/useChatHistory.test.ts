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

import { act, renderHook, waitFor } from '@testing-library/react';

import type { ChatHistoryApi } from '../api/chatHistoryApi';
import { useChatHistory } from './useChatHistory';

const current = { id: 'current', title: 'current', lastMessageAt: undefined };
const next = { id: 'next', title: 'next', lastMessageAt: undefined };
const messages = [{ id: 'message-0', role: 'user' as const, content: 'Hello' }];

it('retains the active transcript and history row when opening or deleting fails', async () => {
  const api: jest.Mocked<ChatHistoryApi> = {
    list: jest.fn().mockResolvedValue([current, next]),
    open: jest
      .fn()
      .mockResolvedValueOnce(messages)
      .mockRejectedValueOnce(new Error('Unavailable')),
    delete: jest.fn().mockRejectedValue(new Error('Unavailable')),
  };
  const { result } = renderHook(() => useChatHistory(api));
  act(() => result.current.setDrawerOpen(true));
  await waitFor(() =>
    expect(result.current.conversations).toEqual([current, next]),
  );

  await act(() => result.current.open(current));
  await act(() => result.current.open(next));
  expect(result.current.openStatus).toBe('error');
  expect(result.current.active).toEqual({ summary: current, messages });

  act(() => result.current.requestDelete(current));
  await act(() => result.current.confirmDelete());
  expect(result.current.confirmation?.status).toBe('error');
  expect(result.current.active?.summary).toBe(current);
  expect(result.current.conversations).toEqual([current, next]);
});

it('ignores a late transcript for a conversation deleted while it was loading', async () => {
  let finishOpen: (items: typeof messages) => void = () => {};
  const pendingOpen = new Promise<typeof messages>(resolve => {
    finishOpen = resolve;
  });
  const api: jest.Mocked<ChatHistoryApi> = {
    list: jest.fn().mockResolvedValue([current, next]),
    open: jest.fn().mockReturnValue(pendingOpen),
    delete: jest.fn().mockResolvedValue(undefined),
  };
  const { result } = renderHook(() => useChatHistory(api));
  act(() => result.current.setDrawerOpen(true));
  await waitFor(() =>
    expect(result.current.conversations).toEqual([current, next]),
  );

  let openResult: Promise<void> | undefined;
  act(() => {
    openResult = result.current.open(current);
    result.current.requestDelete(current);
  });
  await act(() => result.current.confirmDelete());
  await act(async () => {
    finishOpen(messages);
    await openResult;
  });

  expect(result.current.active).toBeUndefined();
  expect(result.current.openStatus).toBe('idle');
  expect(result.current.conversations).toEqual([next]);
});
