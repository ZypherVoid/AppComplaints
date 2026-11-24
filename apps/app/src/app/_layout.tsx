import { LilitaOne_400Regular, useFonts } from '@expo-google-fonts/lilita-one';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { View } from 'react-native';
import { AppEffects } from '../components/AppEffects';
import { Celebration } from '../components/Celebration';
import { FxLayer } from '../components/FxLayer';
import { colors } from '../theme';

export default function RootLayout() {
  const [loaded] = useFonts({ LilitaOne_400Regular });
  if (!loaded) return <View style={{ flex: 1, backgroundColor: colors.bg }} />;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.bg },
          headerTintColor: colors.text,
          headerTitleStyle: { fontFamily: 'LilitaOne_400Regular' },
          contentStyle: { backgroundColor: colors.bg },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="task" options={{ presentation: 'modal', title: 'Quest' }} />
        <Stack.Screen name="leaderboard" options={{ title: 'Weekly Leaderboard' }} />
      </Stack>
      <AppEffects />
      <FxLayer />
      <Celebration />
    </View>
  );
}
