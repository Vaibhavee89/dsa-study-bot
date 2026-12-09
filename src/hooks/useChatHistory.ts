"use client";

import { useSyncExternalStore } from "react";
import {
  EMPTY_CONVERSATIONS,
  getConversations,
  subscribeConversations,
  type Conversation,
} from "@/lib/chat-history";

export function useChatHistory(): Conversation[] {
  return useSyncExternalStore(
    subscribeConversations,
    getConversations,
    () => EMPTY_CONVERSATIONS,
  );
}
