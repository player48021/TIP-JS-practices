import { useEffect, useRef, useState } from 'react';

export function useTaskData({ api, filters }) {
  const { q, completed, priority, categoryId } = filters;
  const [snapshot, setSnapshot] = useState({ tasks: [], categories: [], meta: { total: 0 } });
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState(null);
  const [mutationError, setMutationError] = useState(null);
  const [pending, setPending] = useState(false);
  const [revision, setRevision] = useState(0);
  const mounted = useRef(false);
  const mutation = useRef(null);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      const controller = mutation.current;
      mutation.current = null;
      controller?.abort();
    };
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    let active = true;
    setStatus('loading');
    setError(null);

    async function load() {
      try {
        const result = await api.loadInitialData({ q, completed, priority, categoryId }, { signal });
        if (!active) return;
        setSnapshot(result);
        setStatus('ready');
      } catch (cause) {
        if (!active || signal.aborted || cause?.kind === 'aborted') return;
        setError(cause);
        setStatus('error');
      }
    }

    void load();
    return () => {
      active = false;
      controller.abort();
    };
  }, [api, q, completed, priority, categoryId, revision]);

  function refresh() {
    setRevision(previous => previous + 1);
  }

  async function mutate(operation) {
    if (!mounted.current || mutation.current) return false;
    const controller = new AbortController();
    const { signal } = controller;
    mutation.current = controller;
    setPending(true);
    setMutationError(null);

    const isCurrent = () => mounted.current && mutation.current === controller;

    try {
      await operation({ signal });
      if (!isCurrent()) return false;
      refresh();
      return true;
    } catch (cause) {
      if (isCurrent()) setMutationError(cause);
      return false;
    } finally {
      if (isCurrent()) {
        mutation.current = null;
        setPending(false);
      }
    }
  }

  return {
    snapshot,
    status,
    error,
    mutationError,
    pending,
    refresh,
    saveTask(id, value) {
      return mutate(options => id === null
        ? api.createTask(value, options)
        : api.updateTask(id, value, options));
    },
    toggleTask(task) {
      return mutate(options => api.setTaskCompleted(task.id, !task.completed, options));
    },
    deleteTask(id) {
      return mutate(options => api.deleteTask(id, options));
    },
    resetData() {
      return mutate(options => api.resetDemoData(options));
    },
  };
}
