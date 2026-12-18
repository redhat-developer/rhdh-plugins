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
 * Log metadata for a caught error: its message and, for an `Error`, its
 * stack. Spread it next to other fields, such as `frequency`. An `Error`
 * nested in log metadata is logged as `{}`, so the stack gets its own field.
 */
export const errorLogFields = (
  error: unknown,
): { error: string; stack?: string } =>
  error instanceof Error
    ? { error: error.message, stack: error.stack }
    : { error: String(error) };
