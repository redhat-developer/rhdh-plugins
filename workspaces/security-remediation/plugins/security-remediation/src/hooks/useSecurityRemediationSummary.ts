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

import { useCallback, useEffect, useState } from 'react';

import { useApi } from '@backstage/core-plugin-api';
import type { SecurityRemediationSummary } from '@red-hat-developer-hub/backstage-plugin-security-remediation-common';

import { securityRemediationApiRef } from '../api';

interface SummaryState {
  summary?: SecurityRemediationSummary;
  error?: Error;
  loading: boolean;
}

/** Loads the aggregated Security remediation payload for one entity and SBOM. */
export function useSecurityRemediationSummary(
  entityRef: string,
  sbomId?: string,
): SummaryState & { reload: () => void } {
  const client = useApi(securityRemediationApiRef);
  const [state, setState] = useState<SummaryState>({ loading: false });
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    if (!sbomId) {
      setState({ loading: false });
      return undefined;
    }

    let cancelled = false;
    // Drop the previous SBOM's payload so a new selection never shows stale
    // findings while its own summary is in flight.
    setState({ loading: true });

    client
      .getSummary(entityRef, sbomId)
      .then(summary => {
        if (!cancelled) {
          setState({ summary, loading: false });
        }
      })
      .catch(error => {
        if (!cancelled) {
          setState({
            error: error instanceof Error ? error : new Error(String(error)),
            loading: false,
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [client, entityRef, sbomId, reloadToken]);

  const reload = useCallback(() => {
    setReloadToken(token => token + 1);
  }, []);

  return { ...state, reload };
}
