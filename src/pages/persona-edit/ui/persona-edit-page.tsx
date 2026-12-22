import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, View } from 'react-native';

import { styles, useStore } from '@/entities/demo';
import {
  NAME_MAX,
  PERSONA_LIMIT,
  PHOTO_MAX_BYTES,
  PersonaAvatar,
  RELATION_MAX,
  TRAITS_MAX,
  usePersona,
  usePersonaActions,
  usePersonas,
  type AiPersona,
  type PersonaPhotoFile,
  type PersonaTone,
} from '@/entities/ai-persona';
import { ApiError } from '@/shared/api';
import {
  AppBar,
  Avatar,
  BottomCTA,
  Chips,
  Cta,
  ErrorState,
  Field,
  Icon,
  Image,
  MiniBtn,
  Note,
  Pill,
  Screen,
  Skeleton,
  Text,
  TextArea,
} from '@/shared/ui';

const TONE_OF: Record<string, PersonaTone> = {
  gentle: 'GENTLE',
  careful: 'METICULOUS',
  cheerful: 'CHEERFUL',
  practical: 'PRACTICAL',
};
const TONE_ITEMS = [
  ['none', '정하지 않음'],
  ...styles.map((s) => [s.id, s.name] as const),
] as const;
const toneId = (t: PersonaTone | null) =>
  Object.entries(TONE_OF).find(([, v]) => v === t)?.[0] ?? 'none';

const RELATIONS = ['엄마', '아빠', '할머니', '할아버지', '언니', '오빠'];

const back = () => (router.canGoBack() ? router.back() : router.replace('/my'));

type PhotoDraft = { kind: 'keep' } | { kind: 'remove' } | { kind: 'new'; file: PersonaPhotoFile };

function saveError(e: unknown) {
  if (e instanceof ApiError) {
    if (e.status === 409) return `AI 가족은 ${PERSONA_LIMIT}개까지 만들 수 있어요`;
    if (e.status === 413) return '사진이 너무 커요. 2MB 이하로 올려 주세요';
    if (e.status === 400 && e.message) return e.message;
  }
  return '저장하지 못했어요. 다시 시도해 주세요';
}

function photoError(e: unknown) {
  if (e instanceof ApiError) {
    if (e.status === 413) return '사진이 너무 커서 올리지 못했어요. 2MB 이하로 다시 올려 주세요';
    if (e.status === 400 && e.message) return `사진을 올리지 못했어요. ${e.message}`;
    return `사진을 올리지 못했어요 (${e.status}). 수정에서 다시 올려 주세요`;
  }
  return '사진을 올리지 못했어요. 인터넷 연결을 확인하고 수정에서 다시 올려 주세요';
}

export function PersonaEditPage() {
  const params = useLocalSearchParams<{ id?: string }>();
  const id = params.id ? Number(params.id) : null;
  const { persona, isPending, refetch } = usePersona(id);
  const list = usePersonas();

  if (id != null && isPending) {
    return (
      <Screen header={<AppBar title="AI 가족 수정" onBack={back} />}>
        <Skeleton variant="list" />
      </Screen>
    );
  }
  if (id != null && !persona) {
    return (
      <Screen header={<AppBar title="AI 가족 수정" onBack={back} />}>
        <ErrorState onRetry={() => refetch()} />
      </Screen>
    );
  }
  const full = id == null && (list.data?.length ?? 0) >= PERSONA_LIMIT;
  return <Form key={persona?.id ?? 'new'} persona={persona} full={full} />;
}

function Form({ persona, full }: { persona?: AiPersona; full: boolean }) {
  const showToast = useStore((s) => s.showToast);
  const { create, update, remove, uploadPhoto, deletePhoto } = usePersonaActions();
  const [name, setName] = useState(persona?.name ?? '');
  const [relation, setRelation] = useState(persona?.relationLabel ?? '엄마');
  const [traits, setTraits] = useState(persona?.traits ?? '');
  const [tone, setTone] = useState(toneId(persona?.tonePreset ?? null));
  const [photo, setPhoto] = useState<PhotoDraft>({ kind: 'keep' });
  const [saving, setSaving] = useState(false);
  const [createdId, setCreatedId] = useState<number | null>(null);

  const editing = !!persona;
  const valid = !!name.trim() && !!relation.trim() && !full;
  const shownPhoto =
    photo.kind === 'new' ? photo.file.uri : photo.kind === 'keep' && persona?.hasPhoto;

  const pick = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.4,
    });
    if (res.canceled) return;
    const asset = res.assets[0];
    if (asset.fileSize && asset.fileSize > PHOTO_MAX_BYTES) {
      showToast('사진이 너무 커요. 2MB 이하로 올려 주세요');
      return;
    }
    setPhoto({
      kind: 'new',
      file: { uri: asset.uri, name: asset.fileName, mimeType: asset.mimeType },
    });
  };

  const save = async () => {
    if (!valid || saving) return;
    setSaving(true);
    try {
      const body = {
        name: name.trim(),
        relationLabel: relation.trim(),
        traits: traits.trim(),
        tonePreset: tone === 'none' ? undefined : TONE_OF[tone],
      };
      const existingId = persona?.id ?? createdId;
      const saved =
        existingId != null
          ? await update.mutateAsync({ id: existingId, body })
          : await create.mutateAsync(body);
      setCreatedId(saved.id);
      try {
        if (photo.kind === 'new') await uploadPhoto.mutateAsync({ id: saved.id, file: photo.file });
        if (photo.kind === 'remove' && persona?.hasPhoto) await deletePhoto.mutateAsync(saved.id);
      } catch (e) {
        showToast(`${editing ? '저장했지만' : `${saved.name}을(를) 만들었지만`} ${photoError(e)}`);
        back();
        return;
      }
      showToast(editing ? '저장했어요' : `${saved.name}을(를) 만들었어요`);
      back();
    } catch (e) {
      showToast(saveError(e));
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = () => {
    if (!persona) return;
    Alert.alert(
      `${persona.name}을(를) 지울까요?`,
      '등록한 사진도 함께 지워지고 되돌릴 수 없어요.',
      [
        { text: '취소', style: 'cancel' },
        {
          text: '지우기',
          style: 'destructive',
          onPress: () =>
            remove.mutate(persona.id, {
              onSuccess: () => {
                showToast('AI 가족을 지웠어요');
                back();
              },
              onError: () => showToast('지우지 못했어요. 다시 시도해 주세요'),
            }),
        },
      ],
    );
  };

  return (
    <Screen
      header={<AppBar title={editing ? 'AI 가족 수정' : 'AI 가족 만들기'} onBack={back} />}
      footer={
        <BottomCTA>
          <Cta disabled={!valid || saving} onPress={save}>
            {editing ? '저장' : '만들기'}
          </Cta>
        </BottomCTA>
      }
      contentClassName="gap-3">
      {full && (
        <Note>
          AI 가족은 {PERSONA_LIMIT}개까지 만들 수 있어요. 하나를 지우고 다시 만들어 주세요.
        </Note>
      )}

      <View className="items-center rounded-card bg-card px-5 pb-5 pt-6">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="사진 고르기"
          onPress={pick}
          className="active:opacity-80">
          {shownPhoto ? (
            photo.kind === 'new' ? (
              <Image
                source={{ uri: photo.file.uri }}
                style={{ width: 104, height: 104, borderRadius: 52 }}
                contentFit="cover"
              />
            ) : (
              <PersonaAvatar persona={persona!} size={104} />
            )
          ) : (
            <View className="size-[104px] items-center justify-center rounded-chip bg-inset">
              <Avatar name={name.trim() || '엄마'} size={104} />
            </View>
          )}
          <View className="absolute bottom-0 right-0 size-9 items-center justify-center rounded-chip bg-accent">
            <Icon name="plus" size={18} className="text-on-accent" />
          </View>
        </Pressable>
        <View className="mt-4 flex-row gap-2">
          <MiniBtn onPress={pick}>{shownPhoto ? '사진 바꾸기' : '사진 고르기'}</MiniBtn>
          {!!shownPhoto && (
            <MiniBtn onPress={() => setPhoto({ kind: 'remove' })}>사진 지우기</MiniBtn>
          )}
        </View>
        <Text variant="meta" tone="text3" className="mt-3 text-center">
          사진은 선택이에요. 정사각형으로 잘라서 올려요 (2MB 이하)
        </Text>
      </View>

      <View className="gap-5 rounded-card bg-card p-5">
        <Field
          label="이름"
          value={name}
          onChangeText={setName}
          maxLength={NAME_MAX}
          placeholder="예: 우리 엄마"
          hint={`${name.length}/${NAME_MAX}`}
        />
        <View>
          <Field
            label="부르는 호칭"
            value={relation}
            onChangeText={setRelation}
            maxLength={RELATION_MAX}
            placeholder="예: 엄마"
          />
          <View className="mt-3 flex-row flex-wrap gap-2">
            {RELATIONS.map((r) => (
              <Pill key={r} size="sm" on={relation === r} onPress={() => setRelation(r)}>
                {r}
              </Pill>
            ))}
          </View>
        </View>
        <View>
          <Text variant="meta" tone="text3" className="mb-2">
            특징 (선택)
          </Text>
          <TextArea
            value={traits}
            onChangeText={setTraits}
            maxLength={TRAITS_MAX}
            placeholder={
              '말버릇, 성격, 자주 하는 말을 적어 주세요\n예: 다정하지만 밥 챙겨 먹으라고 자주 잔소리해요'
            }
          />
          <Text variant="meta" tone="text3" className="mt-2">
            {traits.length}/{TRAITS_MAX}
          </Text>
        </View>
      </View>

      <View className="rounded-card bg-card pb-5">
        <Text variant="meta" tone="text3" className="px-5 pt-5">
          말투 (선택)
        </Text>
        <Chips items={TONE_ITEMS} value={tone} onChange={setTone} />
        <Text variant="meta" tone="text3" className="mx-5">
          정하면 내 기본 말투 대신 이 말투로 답해요.
        </Text>
      </View>

      <Note>
        내가 만든 가상의 인물이에요. AI가 쓴 말이고, 실제 그 사람이 한 말이 아니에요. 사진과 특징은
        내 계정에만 보여요.
      </Note>

      {editing && (
        <Pressable
          accessibilityRole="button"
          onPress={confirmDelete}
          className="mt-2 h-12 w-full items-center justify-center active:opacity-60">
          <Text variant="sub" weight="medium" tone="danger">
            이 AI 가족 지우기
          </Text>
        </Pressable>
      )}
    </Screen>
  );
}
