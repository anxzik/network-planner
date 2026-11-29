import { useCallback, useEffect, useRef, useState } from 'react';
import * as Clipboard from 'expo-clipboard';

/** Copy text and remember what was copied for ~1.5s, to show a tick. */
export function useCopy() {
  const [copied, setCopied] = useState(null);
  const timer = useRef(null);

  useEffect(() => () => clearTimeout(timer.current), []);

  const copy = useCallback(async text => {
    try {
      await Clipboard.setStringAsync(String(text));
      setCopied(String(text));
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(null), 1500);
    } catch (err) {
      console.warn('Copy failed', err);
    }
  }, []);

  return { copy, copied };
}
