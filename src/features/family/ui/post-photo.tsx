import { View } from 'react-native';

import { usePostImage, type SharedPost } from '@/entities/shared-post';
import { useT } from '@/shared/lib/i18n';
import { Image } from '@/shared/ui';

import { messages } from '../model/messages';

export function PostPhoto({ post }: { post: SharedPost }) {
  const t = useT(messages);
  const source = usePostImage(post);
  if (!post.hasImage) return null;
  return (
    <View className="mx-5 mt-4 h-44 overflow-hidden rounded-inset bg-inset">
      {source && (
        <Image
          source={source}
          contentFit="cover"
          accessibilityLabel={t.photo}
          className="size-full"
        />
      )}
    </View>
  );
}
