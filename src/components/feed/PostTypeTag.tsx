import { Text, View } from 'react-native';

import { communityColorTone } from '@/constants/communityColors';
import { POST_TYPE_COLORS, postTypeLabel } from '@/constants/postTypes';
import { useTheme } from '@/theme/ThemeProvider';
import type { PostType } from '@/types';

export function PostTypeTag({ type }: { type: PostType }) {
  const theme = useTheme();
  const tone = communityColorTone(POST_TYPE_COLORS[type], theme.scheme);
  return (
    <View style={{ alignSelf: 'flex-start', borderRadius: theme.radius.pill, backgroundColor: tone.background, paddingHorizontal: 10, paddingVertical: 3 }}>
      <Text style={[theme.type.caption, { color: tone.foreground, fontWeight: '600' }]}>{postTypeLabel(type)}</Text>
    </View>
  );
}
