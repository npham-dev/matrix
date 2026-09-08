import { useCallback, useState } from "react";

export function useLoading(method: Function) {
  const [loading, setLoading] = useState(false);

  const wrappedMethod = useCallback(async () => {
    setLoading(true);
    try {
      await method();
    } catch (_) {}
    setLoading(false);
  }, [method]);

  return {
    loading,
    method: wrappedMethod,
  };
}
