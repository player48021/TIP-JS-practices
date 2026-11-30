-- Q1. Задачи и категории.
SELECT t.id, t.title, t.completed, t.priority, c.name AS category_name
FROM public.tasks AS t
JOIN public.categories AS c ON c.id = t.category_id
ORDER BY t.id;

-- Q2. Незавершённые high в категории 2.
SELECT id, title, completed, priority, category_id
FROM public.tasks
WHERE completed = false AND priority = 'high' AND category_id = 2
ORDER BY id;

-- Q3. Регистронезависимый поиск.
SELECT id, title
FROM public.tasks
WHERE title ILIKE '%ПРОВЕР%'
ORDER BY id;

-- Q4. Общее количество задач в каждой категории.
SELECT c.id, c.name, count(t.id) AS task_count
FROM public.categories AS c
LEFT JOIN public.tasks AS t ON t.category_id = c.id
GROUP BY c.id, c.name
ORDER BY c.id;

-- Q5. Сводка по статусам в каждой категории.
SELECT c.id, c.name,
       count(t.id) FILTER (WHERE t.completed) AS completed_count,
       count(t.id) FILTER (WHERE NOT t.completed) AS active_count
FROM public.categories AS c
LEFT JOIN public.tasks AS t ON t.category_id = c.id
GROUP BY c.id, c.name
ORDER BY c.id;

-- Q6. Категории с четырьмя и более задачами.
SELECT c.id, c.name, count(t.id) AS task_count
FROM public.categories AS c
LEFT JOIN public.tasks AS t ON t.category_id = c.id
GROUP BY c.id, c.name
HAVING count(t.id) >= 4
ORDER BY c.id;

-- Q7. Отображение имён полей HTTP API.
SELECT id, title, completed, priority, category_id AS "categoryId"
FROM public.tasks
WHERE id = 4
ORDER BY id;

-- КР4. Все незавершённые high по возрастанию даты создания.
SELECT id, title, created_at
FROM public.tasks
WHERE completed = false AND priority = 'high'
ORDER BY created_at, id;
