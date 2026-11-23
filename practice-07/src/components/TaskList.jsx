import TaskItem from './TaskItem.jsx';

export default function TaskList({ tasks, categories, hasTasks, onToggle, onEdit, onDelete }) {
  return (
    <section aria-labelledby="task-list">
      <h2 id="task-list">Задачи</h2>
      <p>Найдено: {tasks.length}</p>
      {tasks.length === 0 ? (
        <p>{hasTasks ? 'По выбранным фильтрам задачи не найдены.' : 'Задач пока нет. Добавьте первую задачу.'}</p>
      ) : (
        <ul>
          {tasks.map(task => (
            <TaskItem
              key={task.id}
              task={task}
              categoryName={categories.find(category => category.id === task.categoryId)?.name}
              onToggle={onToggle}
              onEdit={onEdit}
              onDelete={onDelete}
            />
          ))}
        </ul>
      )}
    </section>
  );
}
