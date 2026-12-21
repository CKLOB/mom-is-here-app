import { View } from 'react-native';

import { cn } from '@/shared/lib/cn';
import { Avatar, Image } from '@/shared/ui';

import type { AiPersona } from '../api/ai-persona';
import { usePersonaPhoto } from '../model/use-personas';

/** 만든 AI 엄마의 사진. 사진이 없으면 이름 글자로 대신한다 */
export function PersonaAvatar({
  persona,
  size = 40,
  className,
}: {
  persona: Pick<AiPersona, 'id' | 'name' | 'hasPhoto' | 'updatedAt'>;
  size?: number;
  className?: string;
}) {
  const photo = usePersonaPhoto(persona);
  if (!photo) return <Avatar name={persona.name} size={size} />;
  return (
    <View
      className={cn('shrink-0 overflow-hidden rounded-chip bg-muted', className)}
      style={{ width: size, height: size }}>
      <Image
        source={photo}
        style={{ width: size, height: size }}
        contentFit="cover"
        cachePolicy="memory-disk"
        accessibilityLabel={persona.name}
      />
    </View>
  );
}
