import { View } from 'react-native';

import { usePostImage, type SharedPost } from '@/entities/shared-post';
import { Image } from '@/shared/ui';

export function PostPhoto({ post }: { post: SharedPost }) {
  const source = usePostImage(post);
  if (!post.hasImage) return null;
  return (
    <View className="mx-5 mt-4 h-44 overflow-hidden rounded-inset bg-inset">
      {source && (
        <Image
          source={source}
          contentFit="cover"
          accessibilityLabel="소식 사진"
          className="size-full"
        />
      )}
    </View>
  );
}
