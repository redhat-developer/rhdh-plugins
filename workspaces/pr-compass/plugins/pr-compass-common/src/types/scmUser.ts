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

/**
 * Account types of an SCM user.
 *
 * @public
 */
export const ScmUserAccountTypes = {
  User: 'User',
  Bot: 'Bot',
} as const;

/**
 * An account type of an SCM user.
 *
 * @public
 */
export type ScmUserAccountType =
  (typeof ScmUserAccountTypes)[keyof typeof ScmUserAccountTypes];

/**
 * An SCM user, e.g. a pull request author.
 *
 * @public
 */
export type ScmUser = {
  id: string;
  username: string;
  /** Account kind, {@link ScmUserAccountTypes.User} when the SCM does not distinguish bots. */
  accountType: ScmUserAccountType;
  displayName?: string;
  avatarUrl?: string;
};
