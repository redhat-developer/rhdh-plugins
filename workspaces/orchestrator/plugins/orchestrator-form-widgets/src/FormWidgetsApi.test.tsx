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
import { ComponentType } from 'react';
import { act, render } from '@testing-library/react';
import {
  ExampleActiveWidget,
  FormWidgetsApi as PublicFormWidgetsApi,
  useFetch,
} from '@red-hat-developer-hub/backstage-plugin-orchestrator-form-widgets/active';
import { FormWidgetsApi } from './FormWidgetsApi';
import * as utils from './utils';

jest.mock('./utils', () => {
  const actual = jest.requireActual('./utils');
  return {
    ...actual,
    useGetExtraErrors: jest.fn(),
    useGetExtraErrorsForField: jest.fn(),
  };
});

const mockedUseGetExtraErrors = utils.useGetExtraErrors as jest.Mock;
const mockedUseGetExtraErrorsForField =
  utils.useGetExtraErrorsForField as jest.Mock;

describe('FormWidgetsApi', () => {
  beforeEach(() => {
    mockedUseGetExtraErrors.mockReset();
    mockedUseGetExtraErrors.mockReturnValue(jest.fn());
    mockedUseGetExtraErrorsForField.mockReset();
    mockedUseGetExtraErrorsForField.mockReturnValue(jest.fn());
  });

  it('returns undefined review component by default', () => {
    const api = new FormWidgetsApi();
    expect(api.getReviewComponent?.()).toBeUndefined();
  });

  it('decorates form component with widgets and context props', async () => {
    // Pre-load the lazy module so import() resolves from cache
    await import('./FormDecoratorContent');

    const api = new FormWidgetsApi();
    const receivedProps: Record<string, unknown>[] = [];

    const DummyForm = (props: Record<string, unknown>) => {
      receivedProps.push(props);
      return <div data-testid="dummy-form" />;
    };

    const decorator = api.getFormDecorator();
    const Decorated = decorator(
      DummyForm as ComponentType<any>,
    ) as ComponentType<any>;

    render(
      <Decorated
        formData={{ current: { step: {} } }}
        getIsChangedByUser={() => false}
        setIsChangedByUser={() => {}}
      />,
    );

    // Flush the microtask queue so the dynamic import resolves
    // and the state update re-renders the component
    await act(async () => {});

    expect(receivedProps).toHaveLength(1);
    expect(receivedProps[0].widgets).toEqual(
      expect.objectContaining({
        SchemaUpdater: expect.any(Function),
        ActiveTextInput: expect.any(Function),
        ActiveText: expect.any(Function),
        ActiveDropdown: expect.any(Function),
        ActiveMultiSelect: expect.any(Function),
        ActiveBoolean: expect.any(Function),
      }),
    );
    expect(
      (receivedProps[0].widgets as Record<string, unknown>).ExampleActiveWidget,
    ).toBeUndefined();
    expect(receivedProps[0].customValidate).toEqual(expect.any(Function));
    expect(receivedProps[0].getExtraErrors).toEqual(expect.any(Function));
    expect(receivedProps[0].getExtraErrorsForField).toEqual(
      expect.any(Function),
    );
    expect(receivedProps[0].formContext).toEqual(
      expect.objectContaining({
        formData: expect.any(Object),
        getIsChangedByUser: expect.any(Function),
        setIsChangedByUser: expect.any(Function),
      }),
    );
  });

  it('merges additionalWidgets into the built-in registry', async () => {
    await import('./FormDecoratorContent');

    const ExtraWidget = () => <div data-testid="extra-widget" />;
    const api = new FormWidgetsApi({
      additionalWidgets: {
        ExtraWidget: ExtraWidget as any,
      },
    });
    const receivedProps: Record<string, unknown>[] = [];

    const DummyForm = (props: Record<string, unknown>) => {
      receivedProps.push(props);
      return <div data-testid="dummy-form" />;
    };

    const decorator = api.getFormDecorator();
    const Decorated = decorator(
      DummyForm as ComponentType<any>,
    ) as ComponentType<any>;

    render(
      <Decorated
        formData={{ current: { step: {} } }}
        getIsChangedByUser={() => false}
        setIsChangedByUser={() => {}}
      />,
    );

    await act(async () => {});

    expect(receivedProps).toHaveLength(1);
    expect(receivedProps[0].widgets).toEqual(
      expect.objectContaining({
        SchemaUpdater: expect.any(Function),
        ActiveBoolean: expect.any(Function),
        ExtraWidget,
      }),
    );
  });

  it('lets additionalWidgets override a built-in widget name', async () => {
    await import('./FormDecoratorContent');

    const OverrideBoolean = () => <div data-testid="override-boolean" />;
    const api = new FormWidgetsApi({
      additionalWidgets: {
        ActiveBoolean: OverrideBoolean as any,
      },
    });
    const receivedProps: Record<string, unknown>[] = [];

    const DummyForm = (props: Record<string, unknown>) => {
      receivedProps.push(props);
      return <div data-testid="dummy-form" />;
    };

    const decorator = api.getFormDecorator();
    const Decorated = decorator(
      DummyForm as ComponentType<any>,
    ) as ComponentType<any>;

    render(
      <Decorated
        formData={{ current: { step: {} } }}
        getIsChangedByUser={() => false}
        setIsChangedByUser={() => {}}
      />,
    );

    await act(async () => {});

    expect(receivedProps).toHaveLength(1);
    expect(
      (receivedProps[0].widgets as Record<string, unknown>).ActiveBoolean,
    ).toBe(OverrideBoolean);
  });

  it('registers ExampleActiveWidget from the public active entry point', async () => {
    await import('./FormDecoratorContent');

    expect(PublicFormWidgetsApi).toBe(FormWidgetsApi);
    expect(useFetch).toEqual(expect.any(Function));

    const api = new PublicFormWidgetsApi({
      additionalWidgets: {
        ExampleActiveWidget,
      },
    });
    const receivedProps: Record<string, unknown>[] = [];

    const DummyForm = (props: Record<string, unknown>) => {
      receivedProps.push(props);
      return <div data-testid="dummy-form" />;
    };

    const decorator = api.getFormDecorator();
    const Decorated = decorator(
      DummyForm as ComponentType<any>,
    ) as ComponentType<any>;

    render(
      <Decorated
        formData={{ current: { step: {} } }}
        getIsChangedByUser={() => false}
        setIsChangedByUser={() => {}}
      />,
    );

    await act(async () => {});

    expect(receivedProps).toHaveLength(1);
    const widgets = receivedProps[0].widgets as Record<string, unknown>;
    expect(widgets.ExampleActiveWidget).toBe(ExampleActiveWidget);
    expect(widgets.ActiveBoolean).toBe(ExampleActiveWidget);
  });
});
