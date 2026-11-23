import { useState } from 'react';
import { tasks as initialTasks, categories } from './data.js';
import { createInitialFilters } from './variant.js';
import { addTask, getTaskStats, removeTask, selectTasks, toggleTask, updateTask } from './domain/task-service.js';
import TaskForm from './components/TaskForm.jsx';
import TaskFilters from './components/TaskFilters.jsx';
import TaskList from './components/TaskList.jsx';
import TaskStats from './components/TaskStats.jsx';

export default function App() {
  const [tasks, setTasks] = useState(initialTasks);
  const [filters, setFilters] = useState(createInitialFilters);
  const [editingId, setEditingId] = useState(null);
  const [notice, setNotice] = useState('');

  const visibleTasks = selectTasks(tasks, filters);
  const stats = getTaskStats(tasks);
  const editingTask = tasks.find(task => task.id === editingId) ?? null;

  function handleSave(value) {
    if (editingId === null) {
      setTasks(previous => {
        const nextId = Math.max(0, ...previous.map(task => task.id)) + 1;
        return addTask(previous, value, nextId);
      });
      setNotice('Задача создана.');
      return true;
    }

    if (!editingTask) return false;
    setTasks(previous => updateTask(previous, editingId, value));
    setEditingId(null);
    setNotice('Изменения сохранены.');
    return true;
  }

  function handleToggle(id) {
    setTasks(previous => toggleTask(previous, id));
    setNotice('Статус задачи изменён.');
  }

  function handleDelete(id) {
    const task = tasks.find(item => item.id === id);
    if (!task || !window.confirm(`Удалить задачу «${task.title}»?`)) return;

    setTasks(previous => removeTask(previous, id));
    if (editingId === id) setEditingId(null);
    setNotice('Задача удалена.');
  }

  return (
    <main>
      <header>
        <h1>Задачи на React</h1>
        <p>После перезагрузки страницы восстанавливаются исходные задачи.</p>
      </header>
      <div role="status" className="notice">{notice}</div>
      <TaskStats stats={stats} />
      <TaskForm
        key={editingId ?? 'new'}
        categories={categories}
        initialTask={editingTask}
        onSave={handleSave}
        onCancel={() => setEditingId(null)}
      />
      <TaskFilters filters={filters} categories={categories} onChange={setFilters} />
      <TaskList
        tasks={visibleTasks}
        categories={categories}
        hasTasks={tasks.length > 0}
        onToggle={handleToggle}
        onEdit={setEditingId}
        onDelete={handleDelete}
      />
    </main>
  );
}
