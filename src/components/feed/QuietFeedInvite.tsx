import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';

export function QuietFeedInvite() {
  const theme = useTheme();
  return (
    <View
      style={{
        margin: theme.spacing.lg,
        padding: theme.spacing.lg,
        borderRadius: theme.radius.lg,
        backgroundColor: theme.colors.surface,
        gap: theme.spacing.md,
      }}
    >
      <View style={{ gap: theme.spacing.xs }}>
        <Text style={[theme.type.section, { color: theme.colors.text }]}>That’s everything for now</Text>
        <Text style={[theme.type.body, { color: theme.colors.muted }]}>
          Ask a question, share a testimony, or post a prayer request to get a conversation going.
        </Text>
      </View>
      <Pressable
        accessibilityRole="button"
        onPress={() => router.push('/compose')}
        style={({ pressed }) => ({
          minHeight: 48,
          borderRadius: theme.radius.md,
          backgroundColor: theme.colors.primary,
          alignItems: 'center',
          justifyContent: 'center',
          flexDirection: 'row',
          gap: 6,
          opacity: pressed ? 0.8 : 1,
        })}
      >
        <Ionicons color={theme.colors.onPrimary} name="create-outline" size={20} />
        <Text style={[theme.type.section, { color: theme.colors.onPrimary }]}>Start a conversation</Text>
      </Pressable>
    </View>
  );
}
