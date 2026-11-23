import { priorityLabels } from './task-options.js';

const clearedFilters = { q: '', completed: '', priority: '', categoryId: '' };

export default function TaskFilters({ filters, categories, onChange }) {
  function handleChange(event) {
    const { name, value } = event.target;
    onChange({ ...filters, [name]: value });
  }

  return (
    <section aria-labelledby="task-filters">
      <h2 id="task-filters">Фильтры</h2>
      <div className="filter-fields">
        <label>
          Поиск по названию
          <input type="search" name="q" value={filters.q} onChange={handleChange} />
        </label>
        <label>
          Статус
          <select name="completed" value={filters.completed} onChange={handleChange}>
            <option value="">Все статусы</option>
            <option value="false">В работе</option>
            <option value="true">Выполненные</option>
          </select>
        </label>
        <label>
          Приоритет
          <select name="priority" value={filters.priority} onChange={handleChange}>
            <option value="">Все приоритеты</option>
            {Object.entries(priorityLabels).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </label>
        <label>
          Категория
          <select name="categoryId" value={filters.categoryId} onChange={handleChange}>
            <option value="">Все категории</option>
            {categories.map(category => (
              <option key={category.id} value={category.id}>{category.name}</option>
            ))}
          </select>
        </label>
      </div>
      <button type="button" onClick={() => onChange(clearedFilters)}>Сбросить фильтры</button>
    </section>
  );
}
