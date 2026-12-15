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

import {
  applyInjectDataFieldSourceChange,
  changeInjectDataFieldSource,
  dataFieldsToInjectJson,
  propertyKeyForQuestion,
  questionPropertyKeys,
} from './injectDataFields';
import type { WorkflowBuilderDataField } from './types';

describe('dataFieldsToInjectJson', () => {
  it('mirrors only complete rows', () => {
    const regionKey = propertyKeyForQuestion('Region', 'q1');
    const questionKeys = questionPropertyKeys([
      {
        id: 'q1',
        title: 'Region',
        stepId: 'step-1',
        answerType: 'string',
        helpText: '',
        defaultAnswer: '',
        dropdownOptions: '',
        required: false,
        hidden: false,
        readOnly: false,
      },
    ]);

    expect(
      dataFieldsToInjectJson(
        [
          {
            id: 'd1',
            key: 'zone',
            source: 'literal',
            literalValue: 'us-east-1',
          },
          {
            id: 'd2',
            key: 'empty',
            source: 'literal',
            literalValue: '',
          },
          {
            id: 'd3',
            key: 'missing',
            source: 'text',
          },
          {
            id: 'd4',
            key: regionKey,
            source: 'text',
          },
          {
            id: 'd5',
            key: 'padded',
            source: 'literal',
            // Mirror must keep raw value (YAML does not trim).
            literalValue: ' x ',
          },
        ],
        questionKeys,
      ),
    ).toBe(
      JSON.stringify({
        zone: 'us-east-1',
        [regionKey]: `\${ .${regionKey} }`,
        padded: ' x ',
      }),
    );
  });
});

describe('applyInjectDataFieldSourceChange', () => {
  const zoneField = (): WorkflowBuilderDataField => ({
    id: 'd1',
    key: 'zone',
    source: 'literal',
    literalValue: 'us-east-1',
  });

  it('keeps key and literal when switching literal → question → literal', () => {
    const questionKeys = new Set(['zone']);
    const toQuestion = applyInjectDataFieldSourceChange(zoneField(), 'text', {
      questionKeys,
      firstQuestionKey: 'zone',
      fieldIndex: 0,
    });
    expect(toQuestion).toMatchObject({
      key: 'zone',
      source: 'text',
      literalValue: 'us-east-1',
      savedLiteralKey: 'zone',
    });

    const backToLiteral = applyInjectDataFieldSourceChange(
      toQuestion,
      'literal',
      {
        questionKeys,
        firstQuestionKey: 'zone',
        fieldIndex: 0,
      },
    );
    expect(backToLiteral).toMatchObject({
      key: 'zone',
      source: 'literal',
      literalValue: 'us-east-1',
    });
  });

  it('restores arbitrary literal keys via savedLiteralKey', () => {
    const questionKeys = new Set(['zone']);
    const toQuestion = applyInjectDataFieldSourceChange(
      {
        id: 'd1',
        key: 'customThing',
        source: 'literal',
        literalValue: 'x',
      },
      'text',
      {
        questionKeys,
        firstQuestionKey: 'zone',
        fieldIndex: 0,
      },
    );
    expect(toQuestion).toMatchObject({
      key: 'zone',
      savedLiteralKey: 'customThing',
      literalValue: 'x',
    });

    const backToLiteral = applyInjectDataFieldSourceChange(
      toQuestion,
      'literal',
      {
        questionKeys,
        firstQuestionKey: 'zone',
        fieldIndex: 0,
      },
    );
    expect(backToLiteral).toMatchObject({
      key: 'customThing',
      source: 'literal',
      literalValue: 'x',
    });
  });

  it('preserves entityKind across entity → literal → entity', () => {
    const questionKeys = new Set(['zone']);
    const toLiteral = applyInjectDataFieldSourceChange(
      {
        id: 'd1',
        key: 'zone',
        source: 'entity',
        entityKind: 'Resource',
      },
      'literal',
      {
        questionKeys,
        firstQuestionKey: 'zone',
        fieldIndex: 0,
      },
    );
    expect(toLiteral.entityKind).toBe('Resource');

    const backToEntity = applyInjectDataFieldSourceChange(toLiteral, 'entity', {
      questionKeys,
      firstQuestionKey: 'zone',
      fieldIndex: 0,
    });
    expect(backToEntity.entityKind).toBe('Resource');
  });

  it('invents fieldN only when literal key and savedLiteralKey are empty', () => {
    const next = applyInjectDataFieldSourceChange(
      { id: 'd1', key: '', source: 'text' },
      'literal',
      {
        questionKeys: new Set(['zone']),
        firstQuestionKey: 'zone',
        fieldIndex: 2,
      },
    );
    expect(next.key).toBe('field3');
  });
});

describe('changeInjectDataFieldSource', () => {
  const options = {
    questionKeys: new Set(['zone']),
    firstQuestionKey: 'zone',
  };

  it('keeps sibling rows and restores literal→text→literal on the list', () => {
    const fields: WorkflowBuilderDataField[] = [
      {
        id: 'd1',
        key: 'customThing',
        source: 'literal',
        literalValue: 'x',
      },
      {
        id: 'd2',
        key: 'other',
        source: 'literal',
        literalValue: 'y',
      },
    ];

    const toText = changeInjectDataFieldSource(fields, 'd1', 'text', options);
    expect(toText[0]).toMatchObject({
      id: 'd1',
      key: 'zone',
      source: 'text',
      savedLiteralKey: 'customThing',
      literalValue: 'x',
    });
    expect(toText[1]).toEqual(fields[1]);

    const backToLiteral = changeInjectDataFieldSource(
      toText,
      'd1',
      'literal',
      options,
    );
    expect(backToLiteral[0]).toMatchObject({
      id: 'd1',
      key: 'customThing',
      source: 'literal',
      literalValue: 'x',
    });
    expect(backToLiteral[1]).toEqual(fields[1]);
  });

  it('keeps entityKind across text→literal→entity on the list', () => {
    const fields: WorkflowBuilderDataField[] = [
      {
        id: 'd1',
        key: 'zone',
        source: 'text',
        literalValue: 'kept',
        entityKind: 'Resource',
        savedLiteralKey: 'customThing',
      },
    ];

    const toLiteral = changeInjectDataFieldSource(
      fields,
      'd1',
      'literal',
      options,
    );
    expect(toLiteral[0]).toMatchObject({
      key: 'customThing',
      source: 'literal',
      literalValue: 'kept',
      entityKind: 'Resource',
    });

    const toEntity = changeInjectDataFieldSource(
      toLiteral,
      'd1',
      'entity',
      options,
    );
    expect(toEntity[0]).toMatchObject({
      key: 'zone',
      source: 'entity',
      literalValue: 'kept',
      entityKind: 'Resource',
      savedLiteralKey: 'customThing',
    });
  });

  it('returns the same list when fieldId is missing', () => {
    const fields: WorkflowBuilderDataField[] = [
      { id: 'd1', key: 'zone', source: 'literal', literalValue: 'x' },
    ];
    expect(
      changeInjectDataFieldSource(fields, 'missing', 'text', options),
    ).toBe(fields);
  });
});
