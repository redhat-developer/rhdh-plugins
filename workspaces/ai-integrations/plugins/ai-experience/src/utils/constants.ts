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
export const LEARNING_SECTION_ITEMS = [
  {
    titleKey: 'learn.getStarted.title',
    descriptionKey: 'learn.getStarted.description',
    buttonTextKey: 'learn.getStarted.cta',
    buttonLink:
      'https://docs.redhat.com/en/documentation/red_hat_developer_hub/',
    target: '_blank',
  },
  {
    titleKey: 'learn.explore.title',
    descriptionKey: 'learn.explore.description',
    buttonTextKey: 'learn.explore.cta',
    buttonLink: '/catalog',
    target: undefined,
  },
  {
    titleKey: 'learn.learn.title',
    descriptionKey: 'learn.learn.description',
    buttonTextKey: 'learn.learn.cta',
    buttonLink: '/learning-paths',
    target: undefined,
  },
] as const;
