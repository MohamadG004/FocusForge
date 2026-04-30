import { useEffect } from 'react';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { supabase } from '../lib/supabase';
import { fetchUserStats, upsertUserStats } from '../lib/helpers';
import { useStore } from '../store/useStore';

/**
 * Root layout.
 * Listens for Supabase auth state changes and redirects accordingly.
 * On sign-in, bootstraps user stats from the DB into the Zustand store.
 */
export default function RootLayout() {
  const router = useRouter();
  const segments = useSegments();
  const { setUser, setStats, user } = useStore();

  useEffect(() => {
    // Check existing session on mount
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        setUser({ id: session.user.id, email: session.user.email! });
      }
    });

    // Listen for sign-in / sign-out events
    const { data: listener } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (session?.user) {
        const u = { id: session.user.id, email: session.user.email! };
        setUser(u);

        // Bootstrap stats — create row if first login
        let stats = await fetchUserStats(u.id);
        if (!stats) {
          stats = await upsertUserStats({
            user_id: u.id,
            xp: 0,
            level: 0,
            streak: 0,
            last_active_date: null,
          });
        }
        setStats({
          xp: stats.xp,
          level: stats.level,
          streak: stats.streak,
          lastActiveDate: stats.last_active_date,
        });
      } else {
        setUser(null);
      }
    });

    return () => listener.subscription.unsubscribe();
  }, []);

  // Guard: redirect based on auth state
  useEffect(() => {
    const inAuthGroup = segments[0] === '(auth)';
    if (!user && !inAuthGroup) {
      router.replace('/(auth)/login');
    } else if (user && inAuthGroup) {
      router.replace('/(tabs)');
    }
  }, [user, segments]);

  return (
    <>
      <StatusBar style="light" />
      <Stack screenOptions={{ headerShown: false }} />
    </>
  );
}
