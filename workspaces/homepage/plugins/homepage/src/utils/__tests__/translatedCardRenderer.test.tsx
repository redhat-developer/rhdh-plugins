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
import type { ReactNode } from 'react';
import { render, screen } from '@testing-library/react';

import { mockUseTranslation } from '../../test-utils/mockTranslations';
import { createTranslatedCardRenderer } from '../translatedCardRenderer';

jest.mock('../../hooks/useTranslation', () => ({
  useTranslation: () => mockUseTranslation(),
}));

jest.mock('@backstage/core-components', () => ({
  InfoCard: ({ title, children }: { title: string; children: ReactNode }) => (
    <div>
      <h2>{title}</h2>
      {children}
    </div>
  ),
}));

const Content = ({ path }: { path?: string }) => <div>path: {path}</div>;

const renderers = [
  [
    'quick access',
    createTranslatedCardRenderer('quickAccess.title', {
      quickAccessStyle: true,
      defaultTitle: 'Default title',
    }),
    'Quick Access',
  ],
  [
    'default',
    createTranslatedCardRenderer('templates.title', {
      defaultTitle: 'Default title',
    }),
    'Explore Templates',
  ],
] as const;

describe.each(renderers)(
  'createTranslatedCardRenderer with %s style',
  (_style, Renderer, translatedTitle) => {
    it('uses the translated title when none is passed', () => {
      render(<Renderer Content={Content} />);

      expect(screen.getByRole('heading')).toHaveTextContent(translatedTitle);
    });

    it('uses the translated title when it gets the default title', () => {
      render(<Renderer Content={Content} title="Default title" />);

      expect(screen.getByRole('heading')).toHaveTextContent(translatedTitle);
    });

    it('prefers a configured title over the translation', () => {
      render(<Renderer Content={Content} title="Customers" />);

      expect(screen.getByRole('heading')).toHaveTextContent('Customers');
    });

    it('forwards other props to the content', () => {
      const props = { path: '/customers' };
      render(<Renderer Content={Content} {...props} />);

      expect(screen.getByText('path: /customers')).toBeInTheDocument();
    });
  },
);
