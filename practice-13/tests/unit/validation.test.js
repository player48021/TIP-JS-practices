import assert from 'node:assert/strict';
import test from 'node:test';
import { ApiError } from '../../src/errors.js';
import { validateTaskInput } from '../../src/task-validation.js';
import { parseFilters, parsePositiveId } from '../../src/validation.js';

const categories = new Set([1, 2, 3]);

test('parsePositiveId принимает диапазон integer PostgreSQL', () => {
  assert.equal(parsePositiveId('1'), 1);
  assert.equal(parsePositiveId('2147483647'), 2147483647);
});

test('parsePositiveId отклоняет неоднозначные и недопустимые значения', () => {
  for (const value of ['0', '-1', '+1', '01', '1.0', ' 1', '2147483648', 'abc']) {
    assert.equal(parsePositiveId(value), null, value);
  }
});

test('parseFilters разбирает полный набор фильтров', () => {
  const params = new URLSearchParams({
    completed: 'false',
    priority: 'high',
    categoryId: '2',
    q: '  ПРОВЕР  ',
  });
  assert.deepEqual(parseFilters(params), {
    completed: false,
    priority: 'high',
    categoryId: 2,
    q: 'ПРОВЕР',
  });
});

test('parseFilters возвращает нейтральные значения без query', () => {
  assert.deepEqual(parseFilters(new URLSearchParams()), {
    completed: null,
    priority: null,
    categoryId: null,
    q: '',
  });
});

test('parseFilters отклоняет неизвестный и повторённый параметр', () => {
  assert.throws(
    () => parseFilters(new URLSearchParams('page=1')),
    (error) => error instanceof ApiError && error.code === 'INVALID_QUERY',
  );
  assert.throws(
    () => parseFilters(new URLSearchParams('q=a&q=b')),
    (error) => error instanceof ApiError && error.code === 'INVALID_QUERY',
  );
});

test('validateTaskInput нормализует POST без изменения исходного объекта', () => {
  const source = { title: '  Новая задача  ', priority: 'medium', categoryId: 2 };
  const result = validateTaskInput(source, { categoryIds: categories });
  assert.deepEqual(result, { title: 'Новая задача', priority: 'medium', categoryId: 2 });
  assert.equal(source.title, '  Новая задача  ');
  assert.notEqual(result, source);
});

test('validateTaskInput сохраняет false при частичном обновлении', () => {
  assert.deepEqual(
    validateTaskInput({ completed: false }, { partial: true, categoryIds: categories }),
    { completed: false },
  );
});

test('validateTaskInput требует простой объект', () => {
  for (const value of [null, [], 5, 'title']) {
    assert.throws(() => validateTaskInput(value, { categoryIds: categories }), {
      code: 'VALIDATION_ERROR',
    });
  }
});

test('validateTaskInput сообщает пропущенные и неизвестные поля', () => {
  assert.throws(
    () => validateTaskInput({ extra: true }, { categoryIds: categories }),
    (error) => {
      assert.deepEqual(Object.keys(error.details).sort(), [
        'categoryId',
        'extra',
        'priority',
        'title',
      ]);
      return error.code === 'VALIDATION_ERROR';
    },
  );
});

test('validateTaskInput отклоняет пустой PATCH и неизвестную категорию', () => {
  for (const [value, field] of [
    [{}, 'body'],
    [{ categoryId: 999 }, 'categoryId'],
  ]) {
    assert.throws(
      () => validateTaskInput(value, { partial: true, categoryIds: categories }),
      (error) => error.code === 'VALIDATION_ERROR' && Object.hasOwn(error.details, field),
    );
  }
});

test('validateTaskInput проверяет длину, приоритет и типы', () => {
  const options = { partial: true, categoryIds: categories };
  assert.equal(validateTaskInput({ title: 'я'.repeat(100) }, options).title.length, 100);
  const invalid = [
    ['title', 42],
    ['title', '  '],
    ['title', 'я'.repeat(101)],
    ['priority', 'urgent'],
    ['priority', 7],
    ['completed', 'false'],
    ['categoryId', '2'],
    ['categoryId', 2147483648],
  ];
  for (const [field, value] of invalid) {
    assert.throws(
      () => validateTaskInput({ [field]: value }, options),
      (error) => error.code === 'VALIDATION_ERROR' && Object.hasOwn(error.details, field),
    );
  }
});
