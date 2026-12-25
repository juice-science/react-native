import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useLibrary } from '@/game/store';
import { useColors } from '@/components/ui';

export default function Layout() {
  const c = useColors();
  const load = useLibrary((s) => s.load);
  useEffect(() => {
    load();
  }, [load]);
  return (
    <>
      <StatusBar style="auto" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: c.bg },
        }}
      />
    </>
  );
}
