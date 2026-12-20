import * as Location from 'expo-location';
import { useFocusEffect, useIsFocused } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import type { LatLng } from '@/types/models';

export function useDriverTracking(
  bookingId: string | undefined,
  publish: (id: string, coord: LatLng) => Promise<void>
) {
  const focused = useIsFocused();
  const [enabled, setEnabled] = useState(false);
  const [status, setStatus] = useState('GPS désactivé');
  const publishRef = useRef(publish);
  useEffect(() => { publishRef.current = publish; }, [publish]);

  useEffect(() => {
    const listener = AppState.addEventListener('change', (state) => {
      if (state !== 'active') {
        setEnabled(false);
        setStatus('GPS désactivé');
      }
    });
    return () => listener.remove();
  }, []);

  useFocusEffect(useCallback(() => () => {
    setEnabled(false);
    setStatus('GPS désactivé');
  }, []));

  useEffect(() => {
    if (!focused || !bookingId) return;
    if (!enabled) return;
    let cancelled = false;
    let subscription: Location.LocationSubscription | undefined;
    let lastSent = 0;
    let sending = false;
    const fail = (message: string) => {
      if (!cancelled) {
        setStatus(message);
        setEnabled(false);
      }
    };
    const start = async () => {
      setStatus('Activation du GPS…');
      const permission = await Location.requestForegroundPermissionsAsync();
      if (cancelled) return;
      if (permission.status !== 'granted') {
        fail('Permission GPS refusée.');
        return;
      }
      const watcher = await Location.watchPositionAsync(
        { accuracy: Location.Accuracy.High, timeInterval: 10000, distanceInterval: 10 },
        (position) => {
          if (cancelled || sending || Date.now() - lastSent < 10000) return;
          sending = true;
          lastSent = Date.now();
          const { latitude, longitude } = position.coords;
          void publishRef.current(bookingId, { latitude, longitude })
            .then(() => { if (!cancelled) setStatus('Position GPS partagée'); })
            .catch(() => fail('Partage GPS impossible. Vérifiez la connexion.'))
            .finally(() => { sending = false; });
        },
        () => fail('GPS indisponible.')
      );
      if (cancelled) watcher.remove();
      else subscription = watcher;
    };
    void start().catch(() => fail('GPS indisponible.'));
    return () => {
      cancelled = true;
      subscription?.remove();
    };
  }, [bookingId, enabled, focused]);

  const toggle = () => {
    if (enabled) setStatus('GPS désactivé');
    setEnabled(!enabled);
  };
  return { enabled, toggle, status };
}
