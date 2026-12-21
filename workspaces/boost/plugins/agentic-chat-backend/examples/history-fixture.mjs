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

import { randomUUID } from 'node:crypto';
import { createServer } from 'node:http';

const conversationsByUser = new Map();
const now = Math.floor(Date.now() / 1000);

const examples = [
  {
    topic: 'Checking a deployment',
    question: 'How do I check the rollout status?',
    answer:
      'Use `oc rollout status deployment/example` in the target namespace.',
  },
  {
    topic: 'Writing a pull request',
    question: 'What should I include in my pull request?',
    answer: 'Summarize the change and include the checks you ran.',
  },
];

function getConversations(user) {
  if (!conversationsByUser.has(user)) {
    conversationsByUser.set(
      user,
      examples.map(({ topic, question, answer }, index) => ({
        summary: {
          conversation_id: randomUUID(),
          topic_summary: topic,
          last_message_timestamp: now - index * 60,
        },
        turns: [
          {
            started_at: now - index * 60 - 2,
            completed_at: now - index * 60,
            messages: [
              { type: 'user', content: question },
              { type: 'assistant', content: answer },
            ],
          },
        ],
      })),
    );
  }
  return conversationsByUser.get(user);
}

function sendJson(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(body));
}

// Local stand-in for LCore used by the Boost dev app.
createServer(async (req, res) => {
  const { pathname, searchParams } = new URL(req.url, 'http://127.0.0.1');
  const user = searchParams.get('user_id');
  if (!user) return sendJson(res, 400, { error: 'Missing user identity' });

  if (req.method === 'POST' && pathname === '/v1/agent/run') {
    try {
      const chunks = [];
      for await (const chunk of req) chunks.push(chunk);
      const {
        agent,
        prompt,
        inference_provider: provider,
      } = JSON.parse(Buffer.concat(chunks).toString('utf8'));
      if (
        !agent ||
        typeof prompt !== 'string' ||
        !prompt.trim() ||
        !provider?.model
      ) {
        return sendJson(res, 400, { error: 'Missing agent, prompt, or model' });
      }
      return sendJson(res, 202, {
        workflow_id: randomUUID(),
        status: 'running',
        preview_answer: [
          'Start by identifying the **policy or guidance** that applies.',
          'Summarize the request, list the key constraints, and flag decisions that still need an owner.',
          'A review record could look like this.',
          '```json\n{ "status": "pending", "owner": "review team" }\n```',
        ].join('\n\n'),
      });
    } catch {
      return sendJson(res, 400, { error: 'Invalid run request' });
    }
  }

  const conversations = getConversations(user);
  if (req.method === 'GET' && pathname === '/v2/conversations') {
    return sendJson(res, 200, {
      conversations: conversations.map(item => item.summary),
    });
  }

  const id = pathname.match(/^\/v2\/conversations\/([^/]+)$/)?.[1];
  const index = conversations.findIndex(
    item => item.summary.conversation_id === id,
  );
  if (index === -1)
    return sendJson(res, 404, { error: 'Conversation not found' });

  if (req.method === 'GET') {
    return sendJson(res, 200, {
      conversation_id: id,
      chat_history: conversations[index].turns,
    });
  }
  if (req.method === 'DELETE') {
    conversations.splice(index, 1);
    return res.writeHead(204).end();
  }
  return sendJson(res, 405, { error: 'Method not allowed' });
}).listen(8090, '127.0.0.1', () => {
  process.stdout.write('History fixture listening on http://127.0.0.1:8090\n');
});
