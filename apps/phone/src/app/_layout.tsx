import {
  Geist_300Light,
  Geist_400Regular,
  Geist_500Medium,
  Geist_600SemiBold,
  useFonts,
} from '@expo-google-fonts/geist';
import { QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { questionClient } from '../api/client';
import { outbox, useOutboxSender } from '../outbox/outbox';
import { colors } from '../ui/theme';

void SplashScreen.preventAutoHideAsync();

export default function Layout() {
  const [hasFonts, fontProblem] = useFonts({
    Geist_300Light,
    Geist_400Regular,
    Geist_500Medium,
    Geist_600SemiBold,
  });
  const [hasOutbox, setHasOutbox] = useState(false);
  const isReady = hasOutbox && (hasFonts || fontProblem !== null);
  useOutboxSender();

  useEffect(() => {
    void outbox.load().finally(() => {
      setHasOutbox(true);
    });
  }, []);

  useEffect(() => {
    if (isReady) {
      void SplashScreen.hideAsync();
    }
  }, [isReady]);

  if (!isReady) {
    return null;
  }
  return (
    <QueryClientProvider client={questionClient}>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.paper } }}
      />
    </QueryClientProvider>
  );
}
