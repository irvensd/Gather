import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import { IconButton } from '@/components/ui/IconButton';
import { usePreferences } from '@/store/preferences';
import { useTheme } from '@/theme/ThemeProvider';

export function WelcomeCard() {
  const theme = useTheme();
  const dismissed = usePreferences((state) => state.welcomeDismissed);
  const dismiss = usePreferences((state) => state.dismissWelcome);
  if (dismissed) return null;
  const button = {
    flex: 1,
    minHeight: 48,
    borderRadius: theme.radius.md,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    flexDirection: 'row' as const,
    gap: 6,
    paddingHorizontal: theme.spacing.md,
  };
  return (
    <View
      style={{
        marginHorizontal: theme.spacing.lg,
        marginBottom: theme.spacing.md,
        backgroundColor: theme.colors.surface,
        borderRadius: theme.radius.lg,
        borderWidth: 1,
        borderColor: theme.colors.border,
        padding: theme.spacing.lg,
        gap: theme.spacing.md,
      }}
      testID="welcome-card"
    >
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: theme.spacing.sm }}>
        <View style={{ flex: 1, gap: theme.spacing.xs }}>
          <Text accessibilityRole="header" style={[theme.type.section, { color: theme.colors.text }]}>
            Welcome to Gather
          </Text>
          <Text style={[theme.type.body, { color: theme.colors.muted }]}>
            A calm place to ask Bible questions, share what God is doing, and pray for each other. Read anything without an account.
          </Text>
        </View>
        <View style={{ marginTop: -10, marginRight: -10 }}>
          <IconButton color={theme.colors.muted} label="Dismiss welcome" name="close" onPress={dismiss} />
        </View>
      </View>
      <View style={{ flexDirection: 'row', gap: theme.spacing.sm }}>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push('/explore')}
          style={({ pressed }) => [button, { backgroundColor: theme.colors.primary, opacity: pressed ? 0.8 : 1 }]}
        >
          <Ionicons color={theme.colors.onPrimary} name="compass-outline" size={20} />
          <Text style={[theme.type.section, { color: theme.colors.onPrimary }]}>Explore</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push('/(auth)/sign-in')}
          style={({ pressed }) => [
            button,
            { backgroundColor: theme.colors.background, borderWidth: 1, borderColor: theme.colors.border, opacity: pressed ? 0.8 : 1 },
          ]}
        >
          <Text style={[theme.type.section, { color: theme.colors.text }]}>Sign in</Text>
        </Pressable>
      </View>
    </View>
  );
}
