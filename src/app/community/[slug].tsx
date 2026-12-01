import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { CommunityAvatar } from '@/components/community/CommunityAvatar';
import { WeeklyPassage } from '@/components/feed/WeeklyPassage';
import { readableCommunityName } from '@/constants/communities';
import { communityColorFor, communityColorTone } from '@/constants/communityColors';
import { memberLabel, membershipNotice, startedByLabel } from '@/lib/communityBrowse';
import { FeedList } from '@/features/feed/FeedList';
import { ConfirmationDialog } from '@/components/ui/ConfirmationDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { AppError } from '@/lib/backend/errors';
import { IconButton } from '@/components/ui/IconButton';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { ScreenContainer } from '@/components/ui/ScreenContainer';
import { SegmentedFilter } from '@/components/ui/SegmentedFilter';
import { useAuth } from '@/features/auth/AuthProvider';
import { getApi } from '@/lib/backend';
import { usePending } from '@/store/pending';
import { useToast } from '@/store/toast';
import { useTheme } from '@/theme/ThemeProvider';
import type { Community, FeedFilter } from '@/types';

export default function CommunityScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const theme = useTheme();
  const { session } = useAuth();
  const [sort, setSort] = useState<FeedFilter>('new');
  const [rules, setRules] = useState(false);
  const [joinPrompt, setJoinPrompt] = useState(false);
  const client = useQueryClient();
  const community = useQuery({ queryKey: ['community', slug], queryFn: async () => (await getApi()).getCommunity(slug) });
  const capabilities = useQuery({ queryKey: ['capabilities'], enabled: !!session, queryFn: async () => (await getApi()).getCapabilities() });
  const membership = useMutation({
    mutationFn: async (join: boolean) => {
      const current = community.data;
      if (!current) return;
      await (await getApi()).setMembership(current.id, join);
    },
    onMutate: async (join) => {
      await client.cancelQueries({ queryKey: ['community', slug] });
      const previous = client.getQueryData<Community>(['community', slug]);
      if (previous) {
        client.setQueryData<Community>(['community', slug], {
          ...previous,
          joined: join,
          memberCount: Math.max(0, previous.memberCount + (join ? 1 : -1)),
        });
      }
      return { previous };
    },
    onSuccess: (_result, join) => {
      const current = community.data;
      if (current) useToast.getState().show(membershipNotice(current.name, join));
    },
    onError: (_error, _join, context) => {
      if (context?.previous) client.setQueryData(['community', slug], context.previous);
    },
    onSettled: async () => {
      await client.invalidateQueries({ queryKey: ['community', slug] });
      await client.invalidateQueries({ queryKey: ['communities'] });
      await client.invalidateQueries({ queryKey: ['joined'] });
      await client.invalidateQueries({ queryKey: ['feed'] });
    },
  });
  function goBack() {
    if (router.canGoBack()) router.back();
    else router.navigate('/explore');
  }
  if (!community.data) {
    const missing = community.error instanceof AppError && community.error.code === 'not_found';
    return (
      <ScreenContainer>
        <IconButton label="Back" name="chevron-back" onPress={goBack} />
        {community.isPending && !community.isPaused ? (
          <LoadingSkeleton />
        ) : (
          <EmptyState
            title={missing ? 'Community unavailable' : 'Couldn’t load this community'}
            message={missing ? 'This community may have moved or closed.' : 'Check your connection and try again.'}
            icon={missing ? 'people-outline' : 'cloud-offline-outline'}
            actionLabel={missing ? 'Explore communities' : 'Try again'}
            onAction={missing ? () => router.navigate('/explore') : () => void community.refetch()}
          />
        )}
      </ScreenContainer>
    );
  }
  const item = community.data;
  const joined = !!session && item.joined;
  const members = memberLabel(item.memberCount);
  const moderates = !!capabilities.data && (capabilities.data.isAdmin || capabilities.data.communityIds.includes(item.id));

  const tone = communityColorTone(communityColorFor(item.id, item.color), theme.scheme);
  const buttonStyle = {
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
    <ScreenContainer>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <IconButton label="Back" name="chevron-back" onPress={goBack} />
      </View>
      <FeedList
        communityId={item.id}
        filter={sort === 'following' ? 'new' : sort}
        header={
          <View style={{ paddingBottom: theme.spacing.md, gap: theme.spacing.md }}>
            <View
              style={{
                backgroundColor: tone.background,
                marginHorizontal: theme.spacing.lg,
                borderRadius: theme.radius.lg,
                padding: theme.spacing.lg,
                gap: theme.spacing.lg,
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md }}>
                <View style={{ padding: 4, borderRadius: 40, backgroundColor: theme.colors.background }}>
                  <CommunityAvatar icon={item.icon} color={communityColorFor(item.id, item.color)} size={64} />
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text accessibilityRole="header" style={[theme.type.title, { color: theme.colors.text, letterSpacing: -0.4 }]}>
                    {readableCommunityName(item.name)}
                  </Text>
                  {members ? <Text style={[theme.type.body, { color: tone.foreground }]}>{members}</Text> : null}
                </View>
              </View>
              <View style={{ flexDirection: 'row', gap: theme.spacing.sm }}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={joined ? 'Leave community' : 'Join community'}
                  disabled={membership.isPending}
                  onPress={() => {
                    if (!session) {
                      setJoinPrompt(true);
                      return;
                    }
                    membership.mutate(!item.joined);
                  }}
                  style={({ pressed }) => [
                    buttonStyle,
                    {
                      backgroundColor: joined ? theme.colors.background : theme.colors.primary,
                      borderWidth: joined ? 1 : 0,
                      borderColor: theme.colors.border,
                      opacity: pressed || membership.isPending ? 0.8 : 1,
                    },
                  ]}
                  testID="community-join"
                >
                  {joined ? null : <Ionicons color={theme.colors.onPrimary} name="add" size={20} />}
                  <Text style={[theme.type.section, { color: joined ? theme.colors.text : theme.colors.onPrimary }]}>{joined ? 'Leave' : 'Join'}</Text>
                </Pressable>
                {session ? (
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => router.push(`/compose?communityId=${item.id}`)}
                    style={({ pressed }) => [buttonStyle, { backgroundColor: theme.colors.background, opacity: pressed ? 0.8 : 1 }]}
                  >
                    <Ionicons color={theme.colors.text} name="create-outline" size={20} />
                    <Text style={[theme.type.section, { color: theme.colors.text }]}>Post</Text>
                  </Pressable>
                ) : null}
              </View>
            </View>
            {slug === 'sabbath-school' ? <WeeklyPassage /> : null}
            <View style={{ paddingHorizontal: theme.spacing.lg, gap: theme.spacing.sm }}>
              <Text style={[theme.type.body, { color: theme.colors.text }]}>{item.description}</Text>
              <Text style={[theme.type.body, { color: theme.colors.muted }]}>
                {item.createdByUsername ? (
                  <Text onPress={() => router.push(`/user/${item.createdByUsername}`)} style={{ color: theme.colors.text, fontWeight: '600' }}>
                    {startedByLabel(item)}
                  </Text>
                ) : (
                  startedByLabel(item)
                )}
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ expanded: rules }}
                onPress={() => setRules((value) => !value)}
                style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start' }}
              >
                <Text style={[theme.type.body, { color: theme.colors.primary, fontWeight: '600' }]}>{rules ? 'Hide rules' : 'Community rules'}</Text>
                <Ionicons color={theme.colors.primary} name={rules ? 'chevron-up' : 'chevron-down'} size={18} />
              </Pressable>
              {rules ? <Text style={[theme.type.body, { color: theme.colors.text }]}>{item.rules}</Text> : null}
              {moderates ? (
                <View style={{ flexDirection: 'row', gap: theme.spacing.lg }}>
                  <Text
                    onPress={() => router.push(`/edit-community?slug=${item.slug}`)}
                    style={[theme.type.body, { color: theme.colors.primary, fontWeight: '600', minHeight: 44, textAlignVertical: 'center' }]}
                  >
                    Edit community
                  </Text>
                  <Text
                    onPress={() => router.push(`/moderation?community=${item.id}`)}
                    style={[theme.type.body, { color: theme.colors.primary, fontWeight: '600', minHeight: 44, textAlignVertical: 'center' }]}
                  >
                    Reports
                  </Text>
                </View>
              ) : null}
              <SegmentedFilter
                onChange={(value) => setSort(value)}
                options={[
                  { value: 'new', label: 'New' },
                  { value: 'popular', label: 'Popular' },
                ]}
                value={sort === 'following' ? 'new' : sort}
              />
            </View>
          </View>
        }
      />
      <ConfirmationDialog
        visible={joinPrompt && !session}
        title={`Join ${readableCommunityName(item.name)}`}
        message="You need an account to join a community. Sign in to join and see its posts in your Following feed."
        confirmLabel="Sign in"
        onCancel={() => setJoinPrompt(false)}
        onConfirm={() => {
          setJoinPrompt(false);
          usePending.getState().setPending(`/community/${item.slug}`, { type: 'join', communityId: item.id, join: true });
          router.push('/(auth)/sign-in');
        }}
      />
    </ScreenContainer>
  );
}
