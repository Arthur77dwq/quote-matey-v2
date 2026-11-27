import { useCallback, useState } from 'react';

function useFixedQueue<T>(maxSize: number) {
  const [queue, setQueue] = useState<T[]>([]);

  const enqueue = useCallback(
    (item: T) => {
      setQueue((prev) => [...prev, item].slice(-maxSize));
    },
    [maxSize],
  );

  const dequeue = useCallback(() => {
    let removed: T | undefined;

    setQueue((prev) => {
      removed = prev[0];
      return prev.slice(1);
    });

    return removed;
  }, []);

  const clear = useCallback(() => {
    setQueue([]);
  }, []);

  return {
    queue,
    enqueue,
    dequeue,
    clear,
    size: queue.length,
    isFull: queue.length >= maxSize,
  };
}

export default useFixedQueue;
