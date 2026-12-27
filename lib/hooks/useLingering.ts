import { useEffect, useState } from "react";

export function useLingering<T>(value: T | null, ms: number) {
  const [last, setLast] = useState<T | null>(null);
  useEffect(() => {
    if (value !== null) {
      setLast(value);
      return;
    }
    const timer = setTimeout(() => setLast(null), ms);
    return () => clearTimeout(timer);
  }, [value, ms]);
  return { shown: value ?? last, leaving: value === null };
}
