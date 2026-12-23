import { createAiCall, type AiCallController } from './call-controller';

let current: { checkInCallId: number; call: AiCallController } | null = null;

export function startCheckInCall(checkInCallId: number) {
  if (current?.checkInCallId === checkInCallId) return;
  current?.call.dispose();
  const call = createAiCall();
  current = { checkInCallId, call };
  void call.start({ persona: 'MOM', checkInCallId });
}

export const findCheckInCall = (checkInCallId: number) =>
  checkInCallId && current?.checkInCallId === checkInCallId ? current.call : null;

export function releaseCheckInCall(call: AiCallController) {
  if (current?.call === call) current = null;
}
