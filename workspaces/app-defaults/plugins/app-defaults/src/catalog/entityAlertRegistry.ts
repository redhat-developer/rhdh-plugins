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

import type { ReactElement } from 'react';
import type { Entity } from '@backstage/catalog-model';

/**
 * One registered Overview entity alert used to resolve header tab cues.
 *
 * @internal
 */
export type RegisteredEntityAlert = {
  routePath?: string;
  tabCue: boolean;
  filter: (entity: Entity) => boolean;
  loader: () => Promise<ReactElement | null>;
};

let registeredEntityAlerts: RegisteredEntityAlert[] = [];
const listeners = new Set<() => void>();

function notifyEntityAlertRegistryListeners() {
  for (const listener of listeners) {
    listener();
  }
}

/**
 * Populated when the RHDH Overview layout extension is assembled and when the
 * overview layout mounts (header renders before overview content).
 *
 * @internal
 */
export function setRegisteredEntityAlerts(alerts: RegisteredEntityAlert[]) {
  registeredEntityAlerts = alerts;
  notifyEntityAlertRegistryListeners();
}

/** @internal */
export function getRegisteredEntityAlerts(): RegisteredEntityAlert[] {
  return registeredEntityAlerts;
}

/** @internal */
export function subscribeToRegisteredEntityAlerts(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** @internal */
export function resetRegisteredEntityAlertsForTests() {
  registeredEntityAlerts = [];
  notifyEntityAlertRegistryListeners();
}
