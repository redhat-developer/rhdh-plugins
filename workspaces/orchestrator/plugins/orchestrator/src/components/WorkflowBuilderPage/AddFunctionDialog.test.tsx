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

import '@testing-library/jest-dom';

import { fireEvent, render, screen, within } from '@testing-library/react';

import { AddFunctionDialog } from './AddFunctionDialog';

jest.mock('../../hooks/useTranslation', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
}));

const renderDialog = () =>
  render(
    <AddFunctionDialog
      open
      nextName="function1"
      existingNames={['test']}
      onSave={jest.fn()}
      onClose={jest.fn()}
    />,
  );

describe('AddFunctionDialog', () => {
  const inputFor = (testId: string) =>
    within(screen.getByTestId(testId)).getByRole('textbox');

  it('does not show required errors before blur or submit', () => {
    renderDialog();

    expect(
      screen.queryByText('builder.functions.nameRequired'),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText('builder.functions.operationRequired'),
    ).not.toBeInTheDocument();

    fireEvent.click(screen.getByTestId('builder-function-save'));

    expect(
      screen.getByText('builder.functions.operationRequired'),
    ).toBeInTheDocument();
  });

  it('shows a duplicate name as a field error and clears it while typing', () => {
    renderDialog();

    fireEvent.change(inputFor('builder-function-operation'), {
      target: { value: 'some.operation' },
    });
    fireEvent.change(inputFor('builder-function-name'), {
      target: { value: 'test' },
    });
    fireEvent.click(screen.getByTestId('builder-function-save'));

    expect(
      screen.getByText('builder.functions.nameDuplicate'),
    ).toBeInTheDocument();

    fireEvent.change(inputFor('builder-function-name'), {
      target: { value: 'test-2' },
    });
    expect(
      screen.queryByText('builder.functions.nameDuplicate'),
    ).not.toBeInTheDocument();
  });
});
