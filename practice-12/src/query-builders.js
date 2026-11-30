export const taskColumns = `
  id,
  title,
  completed,
  priority,
  category_id AS "categoryId"`;

// В LIKE/ILIKE символы %, _ и \ имеют специальный смысл. API ПР10 выполнял
// буквальный поиск подстроки, поэтому перед добавлением % их нужно экранировать.
export function escapeLikePattern(value) {
  return value.replace(/[\\%_]/g, '\\$&');
}

export function buildListTasksQuery(filters) {
  const { completed = null, priority = null, categoryId = null, q = '' } = filters;
  const values = [];
  const conditions = [];
  function add(condition, value, suffix = '') {
    values.push(value);
    conditions.push(condition + ' $' + values.length + suffix);
  }
  if (completed !== null) add('completed =', completed);
  if (priority !== null) add('priority =', priority);
  if (categoryId !== null) add('category_id =', categoryId);
  if (q) add('title ILIKE', '%' + escapeLikePattern(q) + '%', " ESCAPE '\\'");

  const where = conditions.length ? ' WHERE ' + conditions.join(' AND ') : '';
  return {
    text: 'SELECT ' + taskColumns + ' FROM public.tasks' + where + ' ORDER BY id',
    values,
  };
}

const updateColumns = new Map([
  ['title', 'title'],
  ['completed', 'completed'],
  ['priority', 'priority'],
  ['categoryId', 'category_id'],
]);

export function buildUpdateTaskQuery(id, changes) {
  const fields = Object.keys(changes);
  if (!fields.length || fields.some(field => !updateColumns.has(field))) {
    throw new TypeError('Ожидаются разрешённые поля для изменения задачи.');
  }
  const values = [];
  const assignments = [];
  for (const [field, column] of updateColumns) {
    if (!Object.hasOwn(changes, field)) continue;
    values.push(changes[field]);
    assignments.push(column + ' = $' + values.length);
  }
  values.push(id);
  return {
    text: 'UPDATE public.tasks SET ' + assignments.join(', ') +
      ' WHERE id = $' + values.length + ' RETURNING ' + taskColumns,
    values,
  };
}
