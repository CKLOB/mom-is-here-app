import { declineCheckInCall } from '@/entities/check-in-call';
import { useStore } from '@/entities/demo';
import { checkInCallNative } from '@/shared/lib/check-in-call-native';

type OpenCall = (checkInCallId: number) => void;

const warn = (e: unknown) => {
  if (__DEV__) console.warn('[incoming-call]', e);
};

let openCall: OpenCall | null = null;
let waiting: number | null = null;

export function setCallOpener(open: OpenCall | null) {
  openCall = open;
  if (!open || waiting === null) return;
  const id = waiting;
  waiting = null;
  open(id);
}

const show = (checkInCallId: number) => {
  if (openCall) openCall(checkInCallId);
  else waiting = checkInCallId;
};

const hydrated = () =>
  new Promise<void>((resolve) => {
    if (useStore.persist.hasHydrated()) return resolve();
    const off = useStore.persist.onFinishHydration(() => {
      off();
      resolve();
    });
  });

export function listenNativeCalls(startCall: (checkInCallId: number) => void) {
  const native = checkInCallNative;
  if (!native) return;

  const answer = async (checkInCallId: number) => {
    await hydrated();
    const { onboarded, consents } = useStore.getState();
    if (!onboarded) return native.endCall(checkInCallId);
    if (consents.voice) startCall(checkInCallId);
    show(checkInCallId);
  };

  const drain = () => {
    for (const { action, checkInCallId } of native.takePending()) {
      if (action === 'answer') answer(checkInCallId).catch(warn);
      else declineCheckInCall(checkInCallId).catch(warn);
    }
  };

  native.addListener('onAnswer', drain);
  native.addListener('onDecline', drain);
  drain();
}
