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
  ConversationList,
  ConversationSummary,
  ReferencedDocuments,
} from '../../types';
import {
  createBotMessage,
  createMessage,
  createUserMessage,
  enrichMessagesWithPersistedSources,
  enrichMessagesWithRagLabels,
  getCategorizeMessages,
  getConversationModelFromMessages,
  getTimestamp,
  getTimestampVariablesString,
  normalizeChatUserInput,
  SortOption,
  splitJsonStrings,
  transformDocumentsToSources,
} from '../lightspeed-chatbox-utils';

const referenced_documents: ReferencedDocuments = [
  {
    doc_title: 'About Red Hat Developer Hub',
    doc_description: 'Document description test',
    doc_url:
      'https://docs.redhat.com/en/documentation/red_hat_developer_hub/1.6/html-single/about_red_hat_developer_hub/index',
    source: 'rhdh-product-docs-1_10',
  },
  {
    doc_description: undefined,
    doc_title: 'Adoption Insights in Red Hat Developer Hub',
    doc_url:
      'https://docs.redhat.com/en/documentation/red_hat_developer_hub/1.6/html-single/adoption_insights_in_red_hat_developer_hub/index',
    source: 'v1',
  },
];

describe('getTimestampVariablesString', () => {
  it('should add a leading zero if the number is less than 10', () => {
    expect(getTimestampVariablesString(5)).toBe('05');
  });

  it('should return the number as a string if it is 10 or greater', () => {
    expect(getTimestampVariablesString(10)).toBe('10');
    expect(getTimestampVariablesString(23)).toBe('23');
  });
});

describe('getTimestamp', () => {
  it('should format a given timestamp correctly', () => {
    const unixTimestamp = 1609459200000; // 01 Jan 2021 00:00:00 UTC
    const result = getTimestamp(unixTimestamp);
    expect(result).toBe('01/01/2021, 00:00:00');
  });

  it('should handle single-digit day, month, hour, minute, and second', () => {
    const unixTimestamp = new Date(2024, 0, 5, 3, 7, 9).getTime(); // 05 Jan 2024 03:07:09
    const result = getTimestamp(unixTimestamp);
    expect(result).toBe('05/01/2024, 03:07:09');
  });

  it('should handle end-of-year timestamps correctly', () => {
    const unixTimestamp = new Date(2024, 11, 31, 23, 59, 59).getTime(); // 31 Dec 2024 23:59:59
    const result = getTimestamp(unixTimestamp);
    expect(result).toBe('31/12/2024, 23:59:59');
  });

  it('should handle the beginning of the epoch (0 timestamp)', () => {
    const unixTimestamp = 0; // 01 Jan 1970 00:00:00 UTC
    const result = getTimestamp(unixTimestamp);
    expect(result).toBe('01/01/1970, 00:00:00');
  });

  it('should handle timestamps with daylight saving time shifts', () => {
    const unixTimestamp = new Date(2024, 2, 14, 2, 30, 0).getTime(); // 14 Mar 2024 02:30:00 (DST transition for some regions)
    const result = getTimestamp(unixTimestamp);
    expect(result).toBe('14/03/2024, 02:30:00');
  });
});

describe('splitJsonStrings', () => {
  it('should return the entire string in an array if no `}{` pattern is found', () => {
    const jsonString = '{"key1":"value1","key2":"value2"}';
    const result = splitJsonStrings(jsonString);
    expect(result).toEqual([jsonString]);
  });

  it('should split a concatenated JSON string into individual JSON strings', () => {
    const jsonString = '{"key1":"value1"}{"key2":"value2"}{"key3":"value3"}';
    const result = splitJsonStrings(jsonString);
    expect(result).toEqual([
      '{"key1":"value1"}',
      '{"key2":"value2"}',
      '{"key3":"value3"}',
    ]);
  });

  it('should handle a JSON string with multiple concatenated objects correctly', () => {
    const jsonString =
      '{"key1":"value1"}{"key2":"value2"}{"key3":"value3"}{"key4":"value4"}';
    const result = splitJsonStrings(jsonString);
    expect(result).toEqual([
      '{"key1":"value1"}',
      '{"key2":"value2"}',
      '{"key3":"value3"}',
      '{"key4":"value4"}',
    ]);
  });

  it('should handle a JSON string with edge case of empty objects', () => {
    const jsonString = '{}{}';
    const result = splitJsonStrings(jsonString);
    expect(result).toEqual(['{}', '{}']);
  });

  it('should handle a JSON string with nested braces correctly', () => {
    const jsonString = '{"key1":{"subKey":"subValue"}}{"key2":"value2"}';
    const result = splitJsonStrings(jsonString);
    expect(result).toEqual([
      '{"key1":{"subKey":"subValue"}}',
      '{"key2":"value2"}',
    ]);
  });
});

describe('createMessage', () => {
  it('should create a user message with default values', () => {
    const message = createMessage({
      role: 'user',
      content: 'Hello',
      timestamp: '2024-10-30T10:00:00Z',
    });
    expect(message).toEqual({
      role: 'user',
      name: 'Guest',
      avatar: undefined,
      isLoading: false,
      content: 'Hello',
      timestamp: '2024-10-30T10:00:00Z',
    });
  });

  it('should create a bot message with custom values', () => {
    const message = createMessage({
      role: 'bot',
      name: 'Bot',
      avatar: 'bot-avatar.png',
      isLoading: true,
      content: 'Hello from bot',
      timestamp: '2024-10-30T11:00:00Z',
    });
    expect(message).toEqual({
      role: 'bot',
      name: 'Bot',
      avatar: 'bot-avatar.png',
      isLoading: true,
      content: 'Hello from bot',
      timestamp: '2024-10-30T11:00:00Z',
    });
  });
});

describe('normalizeChatUserInput', () => {
  it('folds intro + ordered list into one paragraph (blank line before list)', () => {
    const input = `Can you please explain me about:

1. How to deploy RH/DH on Operator
2. How to deploy RH/DH on Helm`;
    expect(normalizeChatUserInput(input)).toBe(
      `Can you please explain me about:  \n1\\. How to deploy RH/DH on Operator  \n2\\. How to deploy RH/DH on Helm`,
    );
  });

  it('folds intro + ordered list into one paragraph (single newline before list)', () => {
    const input = `Can you please explain me about:
1. How to deploy RH/DH on Operator
2. How to deploy RH/DH on Helm
3. How to deploy RH/DH on Podman`;
    expect(normalizeChatUserInput(input)).toBe(
      `Can you please explain me about:  \n1\\. How to deploy RH/DH on Operator  \n2\\. How to deploy RH/DH on Helm  \n3\\. How to deploy RH/DH on Podman`,
    );
  });

  it('folds intro + ordered list when list items are indented with leading spaces (single bubble markdown)', () => {
    const input = `Can you please explain me about:
 1. How to deploy RH/DH on Operator
 2. How to deploy RH/DH on Helm`;
    expect(normalizeChatUserInput(input)).toBe(
      `Can you please explain me about:  \n 1\\. How to deploy RH/DH on Operator  \n 2\\. How to deploy RH/DH on Helm`,
    );
  });

  it('folds intro + indented ordered list with blank line before first item', () => {
    const input = `Can you please explain me about:

 1. How to deploy RH/DH on Operator
 2. How to deploy RH/DH on Helm`;
    expect(normalizeChatUserInput(input)).toBe(
      `Can you please explain me about:  \n 1\\. How to deploy RH/DH on Operator  \n 2\\. How to deploy RH/DH on Helm`,
    );
  });

  it('folds intro + bullet list into one paragraph', () => {
    expect(normalizeChatUserInput('Intro:\n\n- one\n- two')).toBe(
      'Intro:  \n\\- one  \n\\- two',
    );
  });

  it('folds intro + bullet list with single newline before first item', () => {
    expect(normalizeChatUserInput('Intro:\n- one\n- two')).toBe(
      'Intro:  \n\\- one  \n\\- two',
    );
  });

  it('folds intro + bullet list when items have leading space before marker', () => {
    expect(normalizeChatUserInput('Intro:\n - one\n - two')).toBe(
      'Intro:  \n \\- one  \n \\- two',
    );
  });

  it('folds intro + unicode bullet (•) lines with hard breaks so they are not one line', () => {
    const input = `explain this:
• rhdh
• backstage`;
    expect(normalizeChatUserInput(input)).toBe(
      `explain this:  \n• rhdh  \n• backstage`,
    );
  });

  it('collapses three or more newlines to at most one blank line', () => {
    expect(normalizeChatUserInput('a\n\n\n\nb')).toBe('a\n\nb');
  });

  it('normalizes CRLF and returns empty for whitespace-only', () => {
    expect(normalizeChatUserInput('  \r\n  \n  ')).toBe('');
  });
});

describe('createUserMessage', () => {
  it('should create a user message with default name if name is not provided', () => {
    const message = createUserMessage({
      content: 'User message',
      timestamp: '2024-10-30T12:00:00Z',
    });
    expect(message).toEqual({
      role: 'user',
      name: 'Guest',
      avatar: undefined,
      isLoading: false,
      content: 'User message',
      timestamp: '2024-10-30T12:00:00Z',
    });
  });

  it('should create a user message with provided name', () => {
    const message = createUserMessage({
      name: 'John',
      avatar: 'alice-avatar.png',
      content: 'Hello, this is John',
      timestamp: '2024-10-30T13:00:00Z',
    });
    expect(message).toEqual({
      role: 'user',
      name: 'John',
      avatar: 'alice-avatar.png',
      isLoading: false,
      content: 'Hello, this is John',
      timestamp: '2024-10-30T13:00:00Z',
    });
  });
});

describe('getConversationModelFromMessages', () => {
  it('returns the latest bot message model name', () => {
    expect(
      getConversationModelFromMessages([
        { role: 'user', name: 'alice' },
        { role: 'bot', name: 'granite-3.3' },
        { role: 'user', name: 'alice' },
        { role: 'bot', name: 'llama-3.1' },
      ]),
    ).toBe('llama-3.1');
  });

  it('returns undefined when there is no bot model', () => {
    expect(getConversationModelFromMessages([])).toBeUndefined();
    expect(
      getConversationModelFromMessages([{ role: 'user', name: 'alice' }]),
    ).toBeUndefined();
    expect(
      getConversationModelFromMessages([{ role: 'bot', name: '  ' }]),
    ).toBeUndefined();
  });
});

describe('createBotMessage', () => {
  it('should create a bot message with provided properties', () => {
    const message = createBotMessage({
      name: 'BotMaster',
      avatar: 'bot-avatar.png',
      content: 'Bot message content',
      timestamp: '2024-10-30T14:00:00Z',
      isLoading: true,
    });
    expect(message).toEqual({
      role: 'bot',
      name: 'BotMaster',
      avatar: 'bot-avatar.png',
      isLoading: true,
      content: 'Bot message content',
      timestamp: '2024-10-30T14:00:00Z',
    });
  });

  it('should create a bot message with source links', () => {
    const message = createBotMessage({
      name: 'BotMaster',
      avatar: 'bot-avatar.png',
      content: 'Bot message content',
      timestamp: '2024-10-30T14:00:00Z',
      isLoading: true,
      sources: transformDocumentsToSources(referenced_documents),
    });

    expect(message?.sources?.sources).toHaveLength(2);
    expect(message).toEqual(
      expect.objectContaining({
        role: 'bot',
        name: 'BotMaster',
        avatar: 'bot-avatar.png',
        isLoading: true,
        content: 'Bot message content',
        timestamp: '2024-10-30T14:00:00Z',
        sources: expect.objectContaining({
          sources: expect.arrayContaining([
            expect.objectContaining({
              isExternal: true,
              link: expect.anything(),
              title: expect.anything(),
              ragSource: expect.anything(),
              headerContent: expect.anything(),
            }),
          ]),
        }),
      }),
    );
  });
});

describe('transformDocumentsToSources', () => {
  it('should return undefined if invalid values are passed to referenced_documents', () => {
    expect(
      transformDocumentsToSources(undefined as unknown as any),
    ).toBeUndefined();
    expect(transformDocumentsToSources(null as unknown as any)).toBeUndefined();
    expect(transformDocumentsToSources([] as unknown as any)).toBeUndefined();
  });

  it('should transform referenced documents into message sources', () => {
    const sources = transformDocumentsToSources(referenced_documents);
    expect(sources?.sources).toHaveLength(2);
    expect(sources).toEqual(
      expect.objectContaining({
        sources: expect.arrayContaining([
          expect.objectContaining({
            isExternal: true,
            link: expect.anything(),
            title: expect.anything(),
            ragSource: 'rhdh-product-docs-1_10',
            headerContent: expect.anything(),
          }),
          expect.objectContaining({
            isExternal: true,
            link: expect.anything(),
            title: expect.anything(),
            ragSource: 'v1',
            headerContent: expect.anything(),
          }),
        ]),
      }),
    );
  });

  it('should omit headerContent when referenced document has no source', () => {
    const sources = transformDocumentsToSources([
      {
        doc_title: 'Untitled source doc',
        doc_url: 'https://example.com/doc',
      },
    ]);
    expect(sources?.sources).toHaveLength(1);
    expect(sources?.sources[0]).toEqual(
      expect.objectContaining({
        title: 'Untitled source doc',
      }),
    );
    expect(sources?.sources[0]).not.toHaveProperty('ragSource');
    expect(sources?.sources[0]).not.toHaveProperty('headerContent');
  });

  it('should add document description in referenced documents into message sources', () => {
    const sources = transformDocumentsToSources(
      referenced_documents.map(rd => ({
        ...rd,
        doc_description: 'Document description test',
      })),
    );
    expect(sources?.sources).toHaveLength(2);
    expect(sources).toEqual(
      expect.objectContaining({
        sources: expect.arrayContaining([
          expect.objectContaining({
            isExternal: true,
            link: expect.anything(),
            title: expect.anything(),
            body: 'Document description test',
          }),
        ]),
      }),
    );
  });

  it('should map OKP offline mode portal URLs to external sources', () => {
    const okpOfflineDocs: ReferencedDocuments = [
      {
        doc_title: 'Configuring authentication in Red Hat Developer Hub',
        doc_description: 'OKP offline product documentation chunk',
        doc_url:
          'http://rhdh-lightspeed-okp.apps.example.com/documentation/red_hat_developer_hub/1.8/html-single/authentication/index',
        source: 'rhdh-product-docs',
      },
    ];

    const sources = transformDocumentsToSources(okpOfflineDocs);
    expect(sources?.sources).toHaveLength(1);
    expect(sources?.sources[0]).toEqual(
      expect.objectContaining({
        title: 'Configuring authentication in Red Hat Developer Hub',
        body: 'OKP offline product documentation chunk',
        link: 'http://rhdh-lightspeed-okp.apps.example.com/documentation/red_hat_developer_hub/1.8/html-single/authentication/index',
        isExternal: true,
        ragSource: 'rhdh-product-docs',
        headerContent: expect.anything(),
      }),
    );
  });
});

describe('enrichMessagesWithRagLabels', () => {
  it('adds headerContent pills to store sources that only have ragSource', () => {
    const storeSources = {
      sources: [
        {
          title: 'my-knowledge.md',
          link: 'https://example.com/my-knowledge.md',
          isExternal: true,
          ragSource: 'my-knowledge',
        },
      ],
    };
    const [enriched] = enrichMessagesWithRagLabels([
      createBotMessage({
        content: 'answer',
        timestamp: '1',
        sources: storeSources as any,
      }),
    ]);
    expect(enriched.sources?.sources[0]).toEqual(
      expect.objectContaining({
        ragSource: 'my-knowledge',
        headerContent: expect.anything(),
      }),
    );
  });

  it('is a no-op when headerContent is already present', () => {
    const withPills = transformDocumentsToSources(referenced_documents);
    const messages = [
      createBotMessage({
        content: 'answer',
        timestamp: '1',
        sources: withPills,
      }),
    ];
    expect(enrichMessagesWithRagLabels(messages)).toBe(messages);
  });
});

describe('enrichMessagesWithPersistedSources', () => {
  it('copies sources from persisted bot messages when live messages lack them', () => {
    const persistedSources = transformDocumentsToSources(referenced_documents);
    const live = [
      createUserMessage({ content: 'question', timestamp: '1' }),
      createBotMessage({ content: 'answer', timestamp: '2' }),
    ];
    const persisted = [
      createUserMessage({ content: 'question', timestamp: '1' }),
      createBotMessage({
        content: 'answer',
        timestamp: '2',
        sources: persistedSources,
      }),
    ];

    const enriched = enrichMessagesWithPersistedSources(live, persisted);
    expect(enriched[1].sources).toEqual(persistedSources);
  });

  it('does not overwrite sources already present on live messages', () => {
    const liveSources = transformDocumentsToSources([
      { doc_title: 'live.md', doc_url: 'https://example.com/live' },
    ]);
    const persistedSources = transformDocumentsToSources(referenced_documents);
    const live = [
      createBotMessage({
        content: 'answer',
        timestamp: '1',
        sources: liveSources,
      }),
    ];
    const persisted = [
      createBotMessage({
        content: 'answer',
        timestamp: '1',
        sources: persistedSources,
      }),
    ];

    const enriched = enrichMessagesWithPersistedSources(live, persisted);
    expect(enriched[0].sources).toEqual(liveSources);
  });
});

describe('getCategorizeMessages', () => {
  const addProps = (c: ConversationSummary) => ({
    customProp: `prop-${c.conversation_id}`,
  });

  const messages: ConversationList = [
    {
      conversation_id: '1',
      last_message_timestamp: Date.now() / 1000,
      topic_summary: 'First message',
    },
    {
      conversation_id: '2',
      last_message_timestamp: (Date.now() - 24 * 60 * 60 * 1000) / 1000,
      topic_summary: 'Second message',
    },
    {
      conversation_id: '3',
      last_message_timestamp: (Date.now() - 5 * 24 * 60 * 60 * 1000) / 1000,
      topic_summary: 'Third message',
    },
    {
      conversation_id: '4',
      last_message_timestamp: (Date.now() - 15 * 24 * 60 * 60 * 1000) / 1000,
      topic_summary: 'Fourth message',
    },
    {
      conversation_id: '5',
      last_message_timestamp: (Date.now() - 45 * 24 * 60 * 60 * 1000) / 1000,
      topic_summary: 'Fifth message',
    },
  ];

  it('categorizes messages into Pinned chats and Chats correctly', () => {
    const pinnedChats: string[] = ['1', '3'];
    const result = getCategorizeMessages(messages, pinnedChats, addProps);

    expect(result['Pinned chats']).toHaveLength(2);
    expect(result['Pinned chats'][0].text).toBe('First message');
    expect(result['Pinned chats'][0].id).toBe('1');
    expect(result['Pinned chats'][1].text).toBe('Third message');
    expect(result['Pinned chats'][1].id).toBe('3');

    expect(result.Chats).toHaveLength(3);
    expect(result.Chats[0].text).toBe('Second message');
    expect(result.Chats[0].id).toBe('2');
    expect(result.Chats[1].text).toBe('Fourth message');
    expect(result.Chats[1].id).toBe('4');
    expect(result.Chats[2].text).toBe('Fifth message');
    expect(result.Chats[2].id).toBe('5');
  });

  it('categorizes all messages as Chats when no pinned chats', () => {
    const pinnedChats: string[] = [];
    const result = getCategorizeMessages(messages, pinnedChats, addProps);

    expect(result['Pinned chats']).toHaveLength(0);
    expect(result.Chats).toHaveLength(5);
    expect(result.Chats[0].text).toBe('First message');
    expect(result.Chats[4].text).toBe('Fifth message');
  });

  it('categorizes all messages as Pinned chats when all are pinned', () => {
    const pinnedChats: string[] = ['1', '2', '3', '4', '5'];
    const result = getCategorizeMessages(messages, pinnedChats, addProps);

    expect(result['Pinned chats']).toHaveLength(5);
    expect(result.Chats).toHaveLength(0);
    expect(result['Pinned chats'][0].text).toBe('First message');
    expect(result['Pinned chats'][4].text).toBe('Fifth message');
  });

  it('sorts messages by last_message_timestamp in descending order', () => {
    const pinnedChats: string[] = [];
    const result = getCategorizeMessages(messages, pinnedChats, addProps);

    // Messages should be sorted by timestamp descending (newest first)
    expect(result.Chats[0].id).toBe('1'); // Most recent
    expect(result.Chats[1].id).toBe('2');
    expect(result.Chats[2].id).toBe('3');
    expect(result.Chats[3].id).toBe('4');
    expect(result.Chats[4].id).toBe('5'); // Oldest
  });

  it('uses translation function when provided', () => {
    const pinnedChats: string[] = [];
    const mockT = jest.fn((key: string) => {
      if (key === 'conversation.category.pinnedChats') return 'Fijados';
      if (key === 'conversation.category.recent') return 'Recientes';
      if (key === 'message.options.label') return 'Opciones';
      return key;
    });

    const result = getCategorizeMessages(
      messages,
      pinnedChats,
      addProps,
      mockT,
    );

    expect(mockT).toHaveBeenCalledWith('conversation.category.pinnedChats');
    expect(mockT).toHaveBeenCalledWith('conversation.category.recent');
    expect(mockT).toHaveBeenCalledWith('message.options.label');
    expect(result.Fijados).toBeDefined();
    expect(result.Recientes).toBeDefined();
    expect(result.Recientes[0].label).toBe('Opciones');
  });

  describe('sorting functionality', () => {
    const sortTestMessages: ConversationList = [
      {
        conversation_id: 'a',
        last_message_timestamp: 1000,
        topic_summary: 'Zeta Chat',
      },
      {
        conversation_id: 'b',
        last_message_timestamp: 3000,
        topic_summary: 'Alpha Chat',
      },
      {
        conversation_id: 'c',
        last_message_timestamp: 2000,
        topic_summary: 'Beta Chat',
      },
    ];

    it('sorts messages by newest first (default)', () => {
      const result = getCategorizeMessages(
        sortTestMessages,
        [],
        addProps,
        undefined,
        'newest',
      );

      expect(result.Chats[0].id).toBe('b'); // timestamp 3000
      expect(result.Chats[1].id).toBe('c'); // timestamp 2000
      expect(result.Chats[2].id).toBe('a'); // timestamp 1000
    });

    it('sorts messages by oldest first', () => {
      const result = getCategorizeMessages(
        sortTestMessages,
        [],
        addProps,
        undefined,
        'oldest',
      );

      expect(result.Chats[0].id).toBe('a'); // timestamp 1000
      expect(result.Chats[1].id).toBe('c'); // timestamp 2000
      expect(result.Chats[2].id).toBe('b'); // timestamp 3000
    });

    it('sorts messages alphabetically ascending (A-Z)', () => {
      const result = getCategorizeMessages(
        sortTestMessages,
        [],
        addProps,
        undefined,
        'alphabeticalAsc',
      );

      expect(result.Chats[0].text).toBe('Alpha Chat');
      expect(result.Chats[1].text).toBe('Beta Chat');
      expect(result.Chats[2].text).toBe('Zeta Chat');
    });

    it('sorts messages alphabetically descending (Z-A)', () => {
      const result = getCategorizeMessages(
        sortTestMessages,
        [],
        addProps,
        undefined,
        'alphabeticalDesc',
      );

      expect(result.Chats[0].text).toBe('Zeta Chat');
      expect(result.Chats[1].text).toBe('Beta Chat');
      expect(result.Chats[2].text).toBe('Alpha Chat');
    });

    it('applies sorting to both pinned and recent sections', () => {
      const result = getCategorizeMessages(
        sortTestMessages,
        ['a', 'c'],
        addProps,
        undefined,
        'alphabeticalAsc',
      );

      // Pinned chats section should be sorted alphabetically
      expect(result['Pinned chats'][0].text).toBe('Beta Chat'); // 'c'
      expect(result['Pinned chats'][1].text).toBe('Zeta Chat'); // 'a'

      // Chats section should also be sorted
      expect(result.Chats[0].text).toBe('Alpha Chat'); // 'b'
    });

    it('uses newest as default when sort option is not provided', () => {
      const result = getCategorizeMessages(sortTestMessages, [], addProps);

      expect(result.Chats[0].id).toBe('b'); // timestamp 3000 (newest)
      expect(result.Chats[2].id).toBe('a'); // timestamp 1000 (oldest)
    });

    it('handles case-insensitive alphabetical sorting', () => {
      const mixedCaseMessages: ConversationList = [
        {
          conversation_id: '1',
          last_message_timestamp: 1000,
          topic_summary: 'apple',
        },
        {
          conversation_id: '2',
          last_message_timestamp: 2000,
          topic_summary: 'Banana',
        },
        {
          conversation_id: '3',
          last_message_timestamp: 3000,
          topic_summary: 'CHERRY',
        },
      ];

      const result = getCategorizeMessages(
        mixedCaseMessages,
        [],
        addProps,
        undefined,
        'alphabeticalAsc',
      );

      expect(result.Chats[0].text).toBe('apple');
      expect(result.Chats[1].text).toBe('Banana');
      expect(result.Chats[2].text).toBe('CHERRY');
    });

    it('handles empty messages array', () => {
      const result = getCategorizeMessages(
        [],
        [],
        addProps,
        undefined,
        'newest',
      );

      expect(result['Pinned chats']).toEqual([]);
      expect(result.Chats).toEqual([]);
    });

    it('handles single message', () => {
      const singleMessage: ConversationList = [
        {
          conversation_id: '1',
          last_message_timestamp: 1000,
          topic_summary: 'Single Chat',
        },
      ];

      const result = getCategorizeMessages(
        singleMessage,
        [],
        addProps,
        undefined,
        'newest',
      );

      expect(result.Chats).toHaveLength(1);
      expect(result.Chats[0].text).toBe('Single Chat');
    });

    it('maintains sort order with same timestamps', () => {
      const sameTimestampMessages: ConversationList = [
        {
          conversation_id: '1',
          last_message_timestamp: 1000,
          topic_summary: 'First Chat',
        },
        {
          conversation_id: '2',
          last_message_timestamp: 1000,
          topic_summary: 'Second Chat',
        },
      ];

      const result = getCategorizeMessages(
        sameTimestampMessages,
        [],
        addProps,
        undefined,
        'alphabeticalAsc',
      );

      expect(result.Chats[0].text).toBe('First Chat');
      expect(result.Chats[1].text).toBe('Second Chat');
    });
  });
});

describe('SortOption type', () => {
  it('should accept valid sort options', () => {
    const validOptions: SortOption[] = [
      'newest',
      'oldest',
      'alphabeticalAsc',
      'alphabeticalDesc',
    ];

    validOptions.forEach(option => {
      expect(
        ['newest', 'oldest', 'alphabeticalAsc', 'alphabeticalDesc'].includes(
          option,
        ),
      ).toBe(true);
    });
  });
});
