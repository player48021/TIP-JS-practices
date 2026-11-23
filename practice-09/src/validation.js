import { ApiError } from './errors.js';

const filterNames = new Set(['completed', 'priority', 'categoryId', 'q']);
const priorities = new Set(['low', 'medium', 'high']);

export function parsePositiveId(raw) {
  if (typeof raw !== 'string' || !/^[1-9]\d*$/.test(raw)) return null;
  const id = Number(raw);
  return Number.isSafeInteger(id) ? id : null;
}

export function parseFilters(searchParams) {
  const seen = new Set();
  for (const name of searchParams.keys()) {
    if (!filterNames.has(name)) {
      throw new ApiError(400, 'INVALID_QUERY', `Неизвестный параметр «${name}».`);
    }
    if (seen.has(name)) {
      throw new ApiError(400, 'INVALID_QUERY', `Параметр «${name}» повторяется.`);
    }
    seen.add(name);
  }

  const rawCompleted = searchParams.get('completed');
  if (rawCompleted !== null && rawCompleted !== 'true' && rawCompleted !== 'false') {
    throw new ApiError(400, 'INVALID_QUERY', 'Параметр completed должен быть true или false.');
  }

  const priority = searchParams.get('priority');
  if (priority !== null && !priorities.has(priority)) {
    throw new ApiError(400, 'INVALID_QUERY', 'Параметр priority должен быть low, medium или high.');
  }

  const rawCategoryId = searchParams.get('categoryId');
  const categoryId = parsePositiveId(rawCategoryId);
  if (rawCategoryId !== null && categoryId === null) {
    throw new ApiError(400, 'INVALID_QUERY', 'Параметр categoryId должен быть положительным целым без ведущих нулей.');
  }

  const q = (searchParams.get('q') ?? '').trim();
  if (q.length > 100) {
    throw new ApiError(400, 'INVALID_QUERY', 'Параметр q после удаления пробелов по краям должен содержать не более 100 символов.');
  }

  return { completed: rawCompleted === null ? null : rawCompleted === 'true', priority, categoryId, q };
}
