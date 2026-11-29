import { useCallback, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  addEntry,
  createEntry,
  HISTORY_LIMIT,
  HISTORY_STORAGE_KEY,
  parseStoredHistory,
  removeEntry,
  serialiseHistory,
} from '../logic/history';

/**
 * Saved calculations, persisted on the device.
 * Writes are skipped until the first read finishes so an empty initial state
 * never overwrites what was stored.
 */
export function useHistory() {
  const [history, setHistory] = useState([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let cancelled = false;
    AsyncStorage.getItem(HISTORY_STORAGE_KEY)
      // Merge rather than replace: anything saved before the read finished is
      // newer than what was stored, so it stays in front.
      .then(text => {
        if (!cancelled) setHistory(prev => [...prev, ...parseStoredHistory(text)].slice(0, HISTORY_LIMIT));
      })
      .catch(err => console.warn('Could not read saved calculations', err))
      .finally(() => { if (!cancelled) setLoaded(true); });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (!loaded) return;
    AsyncStorage.setItem(HISTORY_STORAGE_KEY, serialiseHistory(history))
      .catch(err => console.warn('Could not save calculations', err));
  }, [history, loaded]);

  const save = useCallback(calc => setHistory(prev => addEntry(prev, createEntry(calc))), []);
  const remove = useCallback(id => setHistory(prev => removeEntry(prev, id)), []);
  const clear = useCallback(() => setHistory([]), []);

  return { history, save, remove, clear };
}
