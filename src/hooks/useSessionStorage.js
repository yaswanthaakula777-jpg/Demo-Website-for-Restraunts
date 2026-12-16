import { useEffect, useState } from 'react';
import { loadFromSession, saveToSession } from '../utils/storage';

export function useSessionStorage(key, initialValue) {
  const [storedValue, setStoredValue] = useState(() => loadFromSession(key, initialValue));

  useEffect(() => {
    saveToSession(key, storedValue);
  }, [key, storedValue]);

  return [storedValue, setStoredValue];
}
