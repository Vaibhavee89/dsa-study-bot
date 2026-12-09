"use client";

import { MessageSquarePlus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useChatHistory } from "@/hooks/useChatHistory";
import { cn } from "@/lib/utils";

function relativeTime(timestamp: number): string {
  const minutes = Math.floor((Date.now() - timestamp) / 60_000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(timestamp).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
}

interface ChatHistoryListProps {
  activeId: string | null;
  /** True while a reply is streaming; switching chats is blocked. */
  disabled?: boolean;
  onSelect: (id: string) => void;
  onDelete: (id: string) => void;
  onNew: () => void;
}

export function ChatHistoryList({
  activeId,
  disabled,
  onSelect,
  onDelete,
  onNew,
}: ChatHistoryListProps) {
  const chats = useChatHistory();

  return (
    <div className="space-y-3">
      <Button
        variant="outline"
        className="w-full justify-start"
        onClick={onNew}
        disabled={disabled}
      >
        <MessageSquarePlus className="mr-2 h-4 w-4" />
        New chat
      </Button>

      {chats.length === 0 ? (
        <p className="text-[14px] leading-[22px] text-muted-foreground">
          Your conversations are saved here, in this browser only, so you can
          come back to them later.
        </p>
      ) : (
        <ul className="space-y-1" aria-label="Saved chats">
          {chats.map((chat) => {
            const active = chat.id === activeId;
            return (
              <li
                key={chat.id}
                className={cn(
                  "group flex items-center gap-1 rounded-lg border",
                  active
                    ? "border-primary/40 bg-primary/5"
                    : "border-transparent hover:bg-surface-container-low",
                )}
              >
                <button
                  type="button"
                  disabled={disabled}
                  aria-current={active ? "true" : undefined}
                  onClick={() => onSelect(chat.id)}
                  className="min-w-0 flex-1 rounded-lg px-3 py-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
                >
                  <span className="block truncate text-label font-medium">
                    {chat.title}
                  </span>
                  <span className="block text-label-sm text-muted-foreground">
                    {chat.messages.length} message
                    {chat.messages.length === 1 ? "" : "s"} ·{" "}
                    {relativeTime(chat.updatedAt)}
                  </span>
                </button>
                <button
                  type="button"
                  disabled={disabled}
                  aria-label={`Delete chat: ${chat.title}`}
                  onClick={() => onDelete(chat.id)}
                  className="mr-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-surface-container-high hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
