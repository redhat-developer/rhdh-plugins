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

import { CodeSnippet, Link } from '@backstage/core-components';

import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';

import { useTranslation } from '../../hooks/useTranslation';
import { getImageForIconClass } from '../../utils/icons';

export const MissingConfigurationPage = ({
  description,
  resolution,
  snippet,
  docsUrl,
  /** When true, reduce top spacing so the page can sit under the approval-tool selector. */
  embedded = false,
}: {
  description: string;
  resolution: string;
  snippet: string;
  docsUrl: string;
  embedded?: boolean;
}) => {
  const { t } = useTranslation();

  return (
    <Box
      sx={{
        display: 'flex',
        minHeight: embedded ? '40vh' : '50vh',
        padding: 3,
        paddingLeft: embedded ? 2 : 6,
      }}
      data-testid="missing-configuration-page"
    >
      <Box
        sx={{ flex: 0.8, pr: 2, pt: embedded ? 2 : 8, pl: embedded ? 1 : 3 }}
      >
        <Box sx={{ mb: 2, pt: embedded ? 2 : 12 }}>
          <Typography
            variant="h3"
            component="h1"
            sx={{
              fontSize: '2rem',
              fontWeight: 400,
              margin: '0 0 1rem 0',
            }}
          >
            {t('status.missingConfigurations')}
          </Typography>
          <Typography
            variant="body1"
            sx={{
              lineHeight: '1.5',
              margin: '0 0 1rem 0',
            }}
          >
            {description}
          </Typography>
          <Typography
            variant="body1"
            sx={{
              lineHeight: '1.5',
              margin: '0 0 2rem 0',
            }}
          >
            {resolution}
          </Typography>
          <CodeSnippet
            text={snippet}
            language="yaml"
            showCopyCodeButton
            customStyle={{
              marginBottom: '1rem',
              fontSize: '0.875rem',
            }}
          />
          <Link to={docsUrl} target="_blank" rel="noopener noreferrer">
            {t('common.documentation')}
            <OpenInNewIcon
              style={{ verticalAlign: 'sub', paddingTop: '7px' }}
            />
          </Link>
        </Box>
      </Box>

      <Box
        sx={{
          flex: 1,
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
        }}
      >
        <img
          src={getImageForIconClass('missing-configuration')}
          alt=""
          style={{
            maxWidth: '100%',
            maxHeight: '100%',
            width: 'auto',
            height: 'auto',
            opacity: 0.8,
            objectFit: 'contain',
          }}
        />
      </Box>
    </Box>
  );
};
