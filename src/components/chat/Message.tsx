import { Terminal } from "lucide-react";
import { Markdown } from "./Markdown";

export interface ChatMessageData {
  id: number;
  role: "user" | "assistant";
  content: string;
  /** The reply stopped before it finished; the text is partial. */
  interrupted?: boolean;
}

function AssistantAvatar() {
  return (
    <div
      aria-hidden="true"
      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-outline-variant bg-surface-container text-primary"
    >
      <Terminal className="h-5 w-5" />
    </div>
  );
}

export function Message({ message }: { message: ChatMessageData }) {
  if (message.role === "user") {
    return (
      <div className="flex justify-end">
        <div
          data-testid="user-message"
          className="max-w-xl rounded-lg bg-primary-container px-6 py-4 text-on-primary-container"
        >
          <Markdown onPrimary>{message.content}</Markdown>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-start gap-4" data-testid="assistant-message">
      <AssistantAvatar />
      <div className="flex min-w-0 flex-1 flex-col gap-1 pt-1">
        <span className="text-label-sm font-medium text-muted-foreground">
          DSA Study Bot
        </span>
        <div className="max-w-prose min-w-0 [&:has(table)]:max-w-none">
          <Markdown>{message.content}</Markdown>
        </div>
        {message.interrupted && (
          <p
            role="alert"
            className="mt-1 text-label-sm text-destructive"
            data-testid="interrupted-notice"
          >
            This reply was interrupted and may be incomplete. Send your message
            again to retry.
          </p>
        )}
      </div>
    </div>
  );
}

export function TypingIndicator() {
  return (
    <div className="flex items-start gap-4" role="status" aria-label="Thinking">
      <AssistantAvatar />
      <div className="flex items-center gap-2 pt-4">
        {[0, 0.2, 0.4].map((delay) => (
          <span
            key={delay}
            className="h-2 w-2 animate-bounce rounded-full bg-outline"
            style={{ animationDelay: `${delay}s` }}
          />
        ))}
      </div>
    </div>
  );
}
