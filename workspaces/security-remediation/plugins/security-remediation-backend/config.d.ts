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

/** OAuth2 client-credentials settings for a source or integration. */
export interface ClientCredentialsConfig {
  /**
   * Token endpoint (OIDC discovery/Keycloak compatible).
   *
   * @example "https://sso.example.com/realms/acme/protocol/openid-connect/token"
   * @visibility backend
   */
  tokenUrl: string;

  /** OAuth client id. @visibility backend */
  clientId: string;

  /** OAuth client secret; inject it from the environment or a secret store. @visibility secret */
  clientSecret: string;

  /** Scopes requested with the client-credentials grant. */
  scopes?: string[];

  /**
   * How the client authenticates at the token endpoint.
   *
   * @default "client_secret_basic"
   * @visibility backend
   */
  tokenEndpointAuthMethod?: 'client_secret_basic' | 'client_secret_post';

  /** Token endpoint timeout in milliseconds. @default 10000 @visibility backend */
  timeoutMs?: number;
}

/** Credentials for one source or integration. Use `token` or `clientCredentials`. */
export interface CredentialsConfig {
  /**
   * Static bearer token. Inject it from the environment or a secret store.
   *
   * @visibility secret
   */
  token?: string;

  /** Client-credentials grant; the backend fetches and refreshes the token. */
  clientCredentials?: ClientCredentialsConfig;
}

/** One optional remediation integration. */
export interface LightwellIntegrationConfig {
  /**
   * Implementation type. Defaults to the integration id, so a block named
   * `lightwell` can omit it.
   *
   * @default "lightwell"
   * @visibility backend
   */
  type?: 'lightwell';

  /**
   * Disables the integration without removing its configuration.
   *
   * @default true when a token is configured
   * @visibility backend
   */
  enabled?: boolean;

  /**
   * Base URL of the Lightwell Network API.
   *
   * @default "https://console.redhat.com/api/lightwell/v0.1"
   * @visibility backend
   */
  baseUrl?: string;

  /**
   * Credentials for the Lightwell Network API. Omit for an unauthenticated
   * API.
   *
   * @visibility backend
   */
  auth?: CredentialsConfig;

  /** Inputs for the generated `renovate.json` remediation path. */
  renovate?: {
    /**
     * Preset extended by the generated `renovate.json`.
     *
     * @default "github>lightwell-experience/renovate-config:java-manager#1.0.0"
     * @visibility backend
     */
    preset?: string;

    /**
     * Maven registry the generated rules query for remediated builds.
     *
     * @default "https://packages.redhat.com/lightwell/java/remediated"
     * @visibility backend
     */
    registryUrl?: string;
  };
}

export interface Config {
  'security-remediation': {
    /** Required: the SBOM source (Trustify / TPA). */
    tpa: {
      /**
       * Base URL of the Trustify / TPA instance, without the /api/v3 suffix.
       *
       * @example "http://localhost:8080"
       * @visibility backend
       */
      baseUrl: string;

      /**
       * Optional base URL of the SBOM source web UI, used for deep links.
       *
       * @visibility backend
       */
      uiBaseUrl?: string;

      /**
       * Credentials for TPA. Omit for an unauthenticated instance.
       *
       * @visibility backend
       */
      auth?: CredentialsConfig;

      /**
       * Request timeout in milliseconds.
       *
       * @default 10000
       * @visibility backend
       */
      timeoutMs?: number;
    };

    /**
     * Optional remediation providers keyed by instance id. They enrich the
     * findings from `tpa` but never block them.
     */
    integrations?: Record<string, LightwellIntegrationConfig>;

    devspaces?: {
      /**
       * Base URL of the OpenShift Dev Spaces instance, without a trailing
       * slash. When unset, the Dev Spaces action is not rendered.
       *
       * @example "https://devspaces.apps.example.com"
       * @visibility backend
       */
      baseUrl?: string;

      /**
       * Editor requested by the Dev Spaces factory URL.
       *
       * @default "che-incubator/che-code/latest"
       * @visibility backend
       */
      editor?: string;
    };
  };
}
