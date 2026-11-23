import { useState } from 'react';
import { validateTaskDraft } from '../domain/task-service.js';
import { priorityLabels } from './task-options.js';

function createDraft(task, categories) {
  return {
    title: task?.title ?? '',
    priority: task?.priority ?? 'medium',
    categoryId: String(task?.categoryId ?? categories[0]?.id ?? ''),
  };
}

export default function TaskForm({ categories, initialTask = null, onSave, onCancel }) {
  const [draft, setDraft] = useState(() => createDraft(initialTask, categories));
  const [errors, setErrors] = useState({});
  const [saveError, setSaveError] = useState('');

  function handleChange(event) {
    const { name, value } = event.target;
    setDraft(previous => ({ ...previous, [name]: value }));
  }

  function handleSubmit(event) {
    event.preventDefault();
    setSaveError('');
    const result = validateTaskDraft(draft, categories);
    setErrors(result.errors);
    if (!result.valid) return;

    if (!onSave(result.value)) {
      setSaveError('Не удалось сохранить задачу.');
      return;
    }

    setDraft(createDraft(null, categories));
  }

  return (
    <section aria-labelledby="task-form-heading">
      <h2 id="task-form-heading">{initialTask ? 'Редактирование задачи' : 'Новая задача'}</h2>
      <form noValidate onSubmit={handleSubmit}>
        <div className="form-fields">
          <div>
            <label htmlFor="task-title">Название</label>
            <input
              id="task-title"
              name="title"
              value={draft.title}
              onChange={handleChange}
              aria-invalid={Boolean(errors.title)}
              aria-describedby={errors.title ? 'title-error' : undefined}
              required
            />
            {errors.title && <p id="title-error" className="error">{errors.title}</p>}
          </div>
          <div>
            <label htmlFor="task-priority">Приоритет</label>
            <select
              id="task-priority"
              name="priority"
              value={draft.priority}
              onChange={handleChange}
              aria-invalid={Boolean(errors.priority)}
              aria-describedby={errors.priority ? 'priority-error' : undefined}
              required
            >
              {Object.entries(priorityLabels).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
            {errors.priority && <p id="priority-error" className="error">{errors.priority}</p>}
          </div>
          <div>
            <label htmlFor="task-category">Категория</label>
            <select
              id="task-category"
              name="categoryId"
              value={draft.categoryId}
              onChange={handleChange}
              aria-invalid={Boolean(errors.categoryId)}
              aria-describedby={errors.categoryId ? 'category-error' : undefined}
              required
            >
              {categories.map(category => (
                <option key={category.id} value={category.id}>{category.name}</option>
              ))}
            </select>
            {errors.categoryId && <p id="category-error" className="error">{errors.categoryId}</p>}
          </div>
        </div>
        {saveError && <p role="alert">{saveError}</p>}
        <div className="actions">
          <button className="primary" type="submit">{initialTask ? 'Сохранить изменения' : 'Добавить задачу'}</button>
          {initialTask && <button type="button" onClick={onCancel}>Отменить</button>}
        </div>
      </form>
    </section>
  );
}
