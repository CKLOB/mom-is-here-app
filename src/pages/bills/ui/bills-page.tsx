import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { useBillActions, useBills, type Bill } from '@/entities/daily-care';
import { useStore } from '@/entities/demo';
import { useT } from '@/shared/lib/i18n';
import {
  AppBar,
  BottomCTA,
  Cta,
  EmptyState,
  ErrorState,
  Field,
  ListCard,
  MiniBtn,
  Note,
  Pill,
  Row,
  Screen,
  Sheet,
  Skeleton,
  Text,
} from '@/shared/ui';

import { messages } from './messages';

const REMIND = [0, 1, 3, 7] as const;

const back = () => (router.canGoBack() ? router.back() : router.replace('/'));

const digits = (s: string) => s.replace(/[^0-9]/g, '');

function BillForm({ bill, onClose }: { bill: Bill | null; onClose: () => void }) {
  const t = useT(messages);
  const showToast = useStore((s) => s.showToast);
  const { create, update, remove } = useBillActions();
  const [name, setName] = useState(bill?.name ?? '');
  const [amount, setAmount] = useState(bill?.amount != null ? String(bill.amount) : '');
  const [day, setDay] = useState(bill ? String(bill.dayOfMonth) : '');
  const [remind, setRemind] = useState(bill?.remindDaysBefore ?? 3);
  const dayNum = Number(day);
  const valid = !!name.trim() && dayNum >= 1 && dayNum <= 31;
  const busy = create.isPending || update.isPending || remove.isPending;
  const done = { onSuccess: onClose, onError: () => showToast(t.error) };

  const save = () => {
    const body = {
      name: name.trim(),
      amount: amount ? Number(amount) : null,
      dayOfMonth: dayNum,
      remindDaysBefore: remind,
    };
    if (bill) update.mutate({ id: bill.id, ...body }, done);
    else create.mutate(body, done);
  };

  return (
    <>
      <Text variant="head">{bill ? t.editTitle : t.addTitle}</Text>
      <View className="mt-4 gap-3">
        <Field
          label={t.name}
          value={name}
          onChangeText={setName}
          placeholder={t.namePlaceholder}
          maxLength={50}
        />
        <Field
          label={t.amount}
          value={amount}
          onChangeText={(v) => setAmount(digits(v))}
          placeholder={t.amountPlaceholder}
          keyboardType="number-pad"
          maxLength={10}
        />
        <Field
          label={t.day}
          value={day}
          onChangeText={(v) => setDay(digits(v))}
          placeholder={t.dayPlaceholder}
          keyboardType="number-pad"
          maxLength={2}
          error={day && (dayNum < 1 || dayNum > 31) ? t.dayError : undefined}
        />
        <Text variant="meta" tone="text3">
          {t.remind}
        </Text>
        <View className="flex-row flex-wrap gap-2">
          {REMIND.map((d) => (
            <Pill key={d} on={remind === d} onPress={() => setRemind(d)}>
              {t.remindDays(d)}
            </Pill>
          ))}
        </View>
      </View>
      <Cta className="mt-6" disabled={!valid || busy} onPress={save}>
        {t.save}
      </Cta>
      {bill && (
        <Cta
          tone="danger"
          icon="trash"
          className="mt-2"
          disabled={busy}
          onPress={() => remove.mutate(bill.id, done)}>
          {t.delete}
        </Cta>
      )}
    </>
  );
}

export function BillsPage() {
  const t = useT(messages);
  const showToast = useStore((s) => s.showToast);
  const bills = useBills();
  const { pay } = useBillActions();
  const [editing, setEditing] = useState<Bill | 'new' | null>(null);
  const list = bills.data ?? [];

  return (
    <Screen
      header={<AppBar title={t.title} onBack={back} />}
      footer={
        <BottomCTA>
          <Cta icon="plus" onPress={() => setEditing('new')}>
            {t.add}
          </Cta>
        </BottomCTA>
      }>
      <Note>{t.note}</Note>
      <View className="mt-3">
        {bills.isPending ? (
          <Skeleton variant="list" />
        ) : bills.isError ? (
          <ErrorState onRetry={() => bills.refetch()} />
        ) : list.length === 0 ? (
          <EmptyState art="calendar" title={t.emptyTitle} sub={t.emptySub} />
        ) : (
          <ListCard>
            {list.map((b, i) => (
              <Row
                key={b.id}
                divider={i > 0}
                title={b.name}
                sub={t.sub(b)}
                onPress={() => setEditing(b)}
                right={
                  <MiniBtn
                    onPress={() =>
                      pay.mutate(b, {
                        onSuccess: (next) => showToast(t.paid(b.name, next.nextDueOn)),
                        onError: () => showToast(t.error),
                      })
                    }>
                    {t.pay}
                  </MiniBtn>
                }
              />
            ))}
          </ListCard>
        )}
      </View>
      <Sheet visible={!!editing} onClose={() => setEditing(null)}>
        {editing && (
          <BillForm
            key={editing === 'new' ? 'new' : editing.id}
            bill={editing === 'new' ? null : editing}
            onClose={() => setEditing(null)}
          />
        )}
      </Sheet>
    </Screen>
  );
}
