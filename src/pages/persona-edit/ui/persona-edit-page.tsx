import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, View } from 'react-native';

import { useStore, useStyles } from '@/entities/demo';
import {
  NAME_MAX,
  PERSONA_LIMIT,
  PHOTO_MAX_BYTES,
  PersonaAvatar,
  RELATION_MAX,
  TRAITS_MAX,
  useDefaultVoices,
  usePersona,
  usePersonaActions,
  usePersonas,
  type AiPersona,
  type PersonaPhotoFile,
  type PersonaTone,
} from '@/entities/ai-persona';
import { useSpeechPlayer } from '@/features/voice-chat';
import { ApiError } from '@/shared/api';
import { tr, useT } from '@/shared/lib/i18n';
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

import { messages } from './messages';

const TONE_OF: Record<string, PersonaTone> = {
  gentle: 'GENTLE',
  careful: 'METICULOUS',
  cheerful: 'CHEERFUL',
  practical: 'PRACTICAL',
};
const toneId = (t: PersonaTone | null) =>
  Object.entries(TONE_OF).find(([, v]) => v === t)?.[0] ?? 'none';

const back = () => (router.canGoBack() ? router.back() : router.replace('/my'));

type PhotoDraft = { kind: 'keep' } | { kind: 'remove' } | { kind: 'new'; file: PersonaPhotoFile };

function saveError(e: unknown) {
  const t = tr(messages);
  if (e instanceof ApiError) {
    if (e.status === 409) return t.limit(PERSONA_LIMIT);
    if (e.status === 413) return t.tooBig;
    if (e.status === 400 && e.message) return e.message;
  }
  return t.saveFailed;
}

function photoError(e: unknown) {
  const t = tr(messages);
  if (e instanceof ApiError) {
    if (e.status === 413) return t.photoTooBig;
    if (e.status === 400 && e.message) return t.photoBad(e.message);
    return t.photoStatus(e.status);
  }
  return t.photoOffline;
}

export function PersonaEditPage() {
  const params = useLocalSearchParams<{ id?: string }>();
  const id = params.id ? Number(params.id) : null;
  const { persona, isPending, refetch } = usePersona(id);
  const list = usePersonas();
  const t = useT(messages);

  if (id != null && isPending) {
    return (
      <Screen header={<AppBar title={t.editTitle} onBack={back} />}>
        <Skeleton variant="list" />
      </Screen>
    );
  }
  if (id != null && !persona) {
    return (
      <Screen header={<AppBar title={t.editTitle} onBack={back} />}>
        <ErrorState onRetry={() => refetch()} />
      </Screen>
    );
  }
  const full = id == null && (list.data?.length ?? 0) >= PERSONA_LIMIT;
  return <Form key={persona?.id ?? 'new'} persona={persona} full={full} />;
}

function Form({ persona, full }: { persona?: AiPersona; full: boolean }) {
  const t = useT(messages);
  const styles = useStyles();
  const toneItems = [['none', t.noTone] as const, ...styles.map((s) => [s.id, s.name] as const)];
  const showToast = useStore((s) => s.showToast);
  const { create, update, remove, uploadPhoto, deletePhoto } = usePersonaActions();
  const [name, setName] = useState(persona?.name ?? '');
  const [relation, setRelation] = useState(persona?.relationLabel ?? t.relations[0]);
  const [traits, setTraits] = useState(persona?.traits ?? '');
  const [tone, setTone] = useState(toneId(persona?.tonePreset ?? null));
  const voices = useDefaultVoices(relation.trim()).data ?? [];
  const [voicePick, setVoice] = useState(persona?.voiceKey ?? 'default');
  const voice = voices.some((v) => v.key === voicePick) ? voicePick : 'default';
  const chosenVoice = voices.find((v) => v.key === voice);
  const player = useSpeechPlayer();
  const [previewing, setPreviewing] = useState(false);
  const preview = async (url: string) => {
    setPreviewing(true);
    try {
      await player.play(await (await fetch(url)).arrayBuffer());
    } catch {
      showToast(t.previewFailed);
    } finally {
      setPreviewing(false);
    }
  };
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
      showToast(t.tooBig);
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
        tonePreset: tone === 'none' ? null : TONE_OF[tone],
        ...(voices.length > 0 && { voiceKey: chosenVoice?.key ?? '' }),
      };
      const existingId = persona?.id ?? createdId;
      const saved =
        existingId != null
          ? await update.mutateAsync({ id: existingId, body })
          : await create.mutateAsync(body);
      setCreatedId(saved.id);
      const toneKept = tone === 'none' && !!saved.tonePreset;
      try {
        if (photo.kind === 'new') await uploadPhoto.mutateAsync({ id: saved.id, file: photo.file });
        if (photo.kind === 'remove' && persona?.hasPhoto) await deletePhoto.mutateAsync(saved.id);
      } catch (e) {
        showToast(
          editing ? t.savedButPhoto(photoError(e)) : t.createdButPhoto(saved.name, photoError(e)),
        );
        back();
        return;
      }
      showToast(toneKept ? t.toneKept : editing ? t.saved : t.created(saved.name));
      back();
    } catch (e) {
      showToast(saveError(e));
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = () => {
    if (!persona) return;
    Alert.alert(t.deleteTitle(persona.name), t.deleteBody, [
      { text: t.cancel, style: 'cancel' },
      {
        text: t.delete,
        style: 'destructive',
        onPress: () =>
          remove.mutate(persona.id, {
            onSuccess: () => {
              showToast(t.deleted);
              back();
            },
            onError: () => showToast(t.deleteFailed),
          }),
      },
    ]);
  };

  return (
    <Screen
      header={<AppBar title={editing ? t.editTitle : t.newTitle} onBack={back} />}
      footer={
        <BottomCTA>
          <Cta disabled={!valid || saving} onPress={save}>
            {editing ? t.save : t.create}
          </Cta>
        </BottomCTA>
      }
      contentClassName="gap-3">
      {full && <Note>{t.full(PERSONA_LIMIT)}</Note>}

      <View className="items-center rounded-card bg-card px-5 pb-5 pt-6">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t.pickPhoto}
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
              <Avatar name={name.trim() || t.relations[0]} size={104} />
            </View>
          )}
          <View className="absolute bottom-0 right-0 size-9 items-center justify-center rounded-chip bg-accent">
            <Icon name="plus" size={18} className="text-on-accent" />
          </View>
        </Pressable>
        <View className="mt-4 flex-row gap-2">
          <MiniBtn onPress={pick}>{shownPhoto ? t.changePhoto : t.pickPhoto}</MiniBtn>
          {!!shownPhoto && (
            <MiniBtn onPress={() => setPhoto({ kind: 'remove' })}>{t.removePhoto}</MiniBtn>
          )}
        </View>
        <Text variant="meta" tone="text3" className="mt-3 text-center">
          {t.photoHint}
        </Text>
      </View>

      <View className="gap-5 rounded-card bg-card p-5">
        <Field
          label={t.name}
          value={name}
          onChangeText={setName}
          maxLength={NAME_MAX}
          placeholder={t.namePlaceholder}
          hint={`${name.length}/${NAME_MAX}`}
        />
        <View>
          <Field
            label={t.relation}
            value={relation}
            onChangeText={setRelation}
            maxLength={RELATION_MAX}
            placeholder={t.relationPlaceholder}
          />
          <View className="mt-3 flex-row flex-wrap gap-2">
            {t.relations.map((r) => (
              <Pill key={r} size="sm" on={relation === r} onPress={() => setRelation(r)}>
                {r}
              </Pill>
            ))}
          </View>
        </View>
        <View>
          <Text variant="meta" tone="text3" className="mb-2">
            {t.traits}
          </Text>
          <TextArea
            value={traits}
            onChangeText={setTraits}
            maxLength={TRAITS_MAX}
            placeholder={t.traitsPlaceholder}
          />
          <Text variant="meta" tone="text3" className="mt-2">
            {traits.length}/{TRAITS_MAX}
          </Text>
        </View>
      </View>

      <View className="rounded-card bg-card pb-5">
        <Text variant="meta" tone="text3" className="px-5 pt-5">
          {t.tone}
        </Text>
        <Chips wrap items={toneItems} value={tone} onChange={setTone} />
        <Text variant="meta" tone="text3" className="mx-5">
          {t.toneHint}
        </Text>
      </View>

      {voices.length > 0 && (
        <View className="rounded-card bg-card pb-5">
          <Text variant="meta" tone="text3" className="px-5 pt-5">
            {t.voice}
          </Text>
          <Chips
            wrap
            items={[
              ['default', t.defaultVoice] as const,
              ...voices.map((v) => [v.key, v.name] as const),
            ]}
            value={voice}
            onChange={setVoice}
          />
          {chosenVoice?.previewUrl && (
            <View className="mx-5 mb-3 flex-row">
              <MiniBtn
                icon="speakerWave"
                onPress={() =>
                  !previewing && chosenVoice.previewUrl && preview(chosenVoice.previewUrl)
                }>
                {t.preview}
              </MiniBtn>
            </View>
          )}
          <Text variant="meta" tone="text3" className="mx-5">
            {t.voiceHint}
          </Text>
        </View>
      )}

      <Note>{t.note}</Note>

      {editing && (
        <Pressable
          accessibilityRole="button"
          onPress={confirmDelete}
          className="mt-2 h-12 w-full items-center justify-center active:opacity-60">
          <Text variant="sub" weight="medium" tone="danger">
            {t.deleteThis}
          </Text>
        </Pressable>
      )}
    </Screen>
  );
}
