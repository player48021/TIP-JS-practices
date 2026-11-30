-- Run with psql -X -f examples/transaction.sql on the practice database.
SELECT id, completed AS before_transaction FROM public.tasks WHERE id = 4;

BEGIN;
UPDATE public.tasks SET completed = NOT completed WHERE id = 4
RETURNING id, completed AS inside_transaction;

-- The CHECK constraint deliberately rejects the second change.
\set ON_ERROR_STOP off
UPDATE public.tasks SET priority = 'invalid' WHERE id = 4;
\set ON_ERROR_STOP on
ROLLBACK;

SELECT id, completed AS after_rollback FROM public.tasks WHERE id = 4;
