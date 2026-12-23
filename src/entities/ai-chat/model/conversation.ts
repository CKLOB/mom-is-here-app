import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export type ChatPartner =
  { kind: 'basic' } | { kind: 'clone' } | { kind: 'persona'; personaId: number };

const PARTNER_MAX = 200;

type ConversationState = {
  conversationId: number | null;
  partners: Record<number, ChatPartner>;
  setConversationId: (id: number | null) => void;
  setPartner: (id: number, partner: ChatPartner) => void;
  forget: (id: number) => void;
  clear: () => void;
};

export const useConversation = create<ConversationState>()(
  persist(
    (set) => ({
      conversationId: null,
      partners: {},
      setConversationId: (conversationId) => set({ conversationId }),
      setPartner: (id, partner) =>
        set((s) => ({
          partners: Object.fromEntries(
            Object.entries({ ...s.partners, [id]: partner }).slice(-PARTNER_MAX),
          ),
        })),
      forget: (id) =>
        set((s) => {
          const { [id]: _gone, ...partners } = s.partners;
          return { partners, conversationId: s.conversationId === id ? null : s.conversationId };
        }),
      clear: () => set({ conversationId: null, partners: {} }),
    }),
    {
      name: 'ai-chat-conversation',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ conversationId, partners }) => ({ conversationId, partners }),
    },
  ),
);
