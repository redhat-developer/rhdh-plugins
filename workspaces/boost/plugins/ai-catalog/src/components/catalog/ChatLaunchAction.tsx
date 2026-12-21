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

import { stringifyEntityRef, type Entity } from '@backstage/catalog-model';
import { useRouteRef } from '@backstage/frontend-plugin-api';
import { usePermission } from '@backstage/plugin-permission-react';
import {
  ButtonIcon,
  ButtonLink,
  Menu,
  MenuItem,
  MenuTrigger,
} from '@backstage/ui';
import { agenticChatPermission } from '@red-hat-developer-hub/backstage-plugin-agentic-chat-common';
import { RiChat3Line, RiMore2Line } from '@remixicon/react';

import { useTranslation } from '../../hooks/useTranslation';
import { chatRouteRef } from '../../routes';
import { isChatAgent } from '../../utils/entityFields';

type ChatLaunchProps = { entity: Entity; details?: boolean };

export function ChatLaunchAction(props: ChatLaunchProps) {
  return isChatAgent(props.entity) ? <RoutedChatAction {...props} /> : null;
}

function RoutedChatAction(props: ChatLaunchProps) {
  const chatRoute = useRouteRef(chatRouteRef);
  if (!chatRoute) return null;
  return <AgentChatLink {...props} path={chatRoute()} />;
}

function AgentChatLink({
  entity,
  details,
  path,
}: ChatLaunchProps & { path: string }) {
  const { t } = useTranslation();
  const { allowed, loading } = usePermission({
    permission: agenticChatPermission,
  });
  if (!allowed || loading) return null;

  const query = new URLSearchParams({ agentRef: stringifyEntityRef(entity) });
  const href = `${path}?${query}`;
  const icon = <RiChat3Line aria-hidden size={16} />;
  if (details) {
    return (
      <ButtonLink size="small" variant="secondary" iconStart={icon} href={href}>
        {t('chat.chatWithAgent')}
      </ButtonLink>
    );
  }

  return (
    <MenuTrigger>
      <ButtonIcon
        size="small"
        variant="tertiary"
        icon={<RiMore2Line />}
        aria-label={t('chat.moreActions', {
          title: entity.metadata.title ?? entity.metadata.name,
        })}
      />
      <Menu placement="bottom end">
        <MenuItem href={href} iconStart={icon}>
          {t('chat.useInChat')}
        </MenuItem>
      </Menu>
    </MenuTrigger>
  );
}
