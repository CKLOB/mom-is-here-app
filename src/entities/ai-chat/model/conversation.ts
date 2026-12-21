import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

type ConversationState = {
  conversationId: number | null;
  setConversationId: (id: number | null) => void;
};

export const useConversation = create<ConversationState>()(
  persist(
    (set) => ({
      conversationId: null,
      setConversationId: (conversationId) => set({ conversationId }),
    }),
    {
      name: 'ai-chat-conversation',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ conversationId }) => ({ conversationId }),
    },
  ),
);
