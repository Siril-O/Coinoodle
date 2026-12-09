import { useCallback, useEffect, useState } from 'react';
import { Platform } from 'react-native';
import { screenFromHash, screenHash, type Screen } from './routes';

// Hash routes survive refresh on static hosts, including GitHub Pages.
export function useScreen(): [Screen, (screen: Screen) => void] {
  const [screen, update] = useState<Screen>(() => Platform.OS !== 'web' || typeof window === 'undefined' ? 'activities' : screenFromHash(window.location.hash));
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    function restore() { update(screenFromHash(window.location.hash)); }
    window.history.replaceState({ ...window.history.state, coinoodle: true }, '', screenHash(screenFromHash(window.location.hash)));
    window.addEventListener('popstate', restore);
    window.addEventListener('hashchange', restore);
    return () => { window.removeEventListener('popstate', restore); window.removeEventListener('hashchange', restore); };
  }, []);
  const navigate = useCallback((next: Screen) => {
    if (Platform.OS === 'web' && typeof window !== 'undefined' && window.location.hash !== screenHash(next)) {
      if (next === 'activities' && window.history.state?.coinoodle && window.history.state?.from === 'activities') window.history.back();
      else window.history.pushState({ coinoodle: true, from: screenFromHash(window.location.hash) }, '', screenHash(next));
    }
    update(next);
  }, []);
  return [screen, navigate];
}
