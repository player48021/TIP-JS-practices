export function selectTasks(tasks, { completed, priority, categoryId, q }) {
  const search = q.toLocaleLowerCase('ru-RU');
  return tasks.filter(task => (
    (completed === null || task.completed === completed) &&
    (priority === null || task.priority === priority) &&
    (categoryId === null || task.categoryId === categoryId) &&
    (search === '' || task.title.toLocaleLowerCase('ru-RU').includes(search))
  ));
}

export function findTask(tasks, id) {
  return tasks.find(task => task.id === id) ?? null;
}
