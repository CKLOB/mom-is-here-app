import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

type ConversationState = {
  /** 이어 갈 대화. 서버에 대화 목록 API가 없어 기기에 저장해 둔다 */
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
