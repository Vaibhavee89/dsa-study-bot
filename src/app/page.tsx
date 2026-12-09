"use client";

import { useEffect, useRef, useState } from "react";
import { StudySidebar } from "@/components/sidebar";
import { ChatHeader } from "@/components/chat/ChatHeader";
import { Composer } from "@/components/chat/Composer";
import {
  Message,
  TypingIndicator,
  type ChatMessageData,
} from "@/components/chat/Message";
import { getLearnerContextForChat } from "@/lib/coach-context";
import { getPreferences } from "@/lib/preferences";
import { CHAT_ERROR_MESSAGE, streamChat } from "@/lib/chat-client";
import {
  deleteConversation,
  getConversation,
  getConversations,
  newConversationId,
  saveConversation,
} from "@/lib/chat-history";

const STUDY_PLAN_PROMPT =
  "Analyze my progress and LeetCode activity. What is my current level, what are my strengths and gaps, and what should I work on next? Build me a study plan with the next problems I should pick up.";

const GREETING: ChatMessageData = {
  id: 1,
  role: "assistant",
  content:
    "Hello! I'm your DSA Study Bot. Share a LeetCode problem link and your specific question, and I'll help you understand the approach without giving away the solution.",
};

const EXAMPLE_PROMPTS = [
  {
    title: "Problem Understanding",
    prompt:
      "I'm stuck on LeetCode #121 (Best Time to Buy and Sell Stock). Can you help me understand what patterns I should look for?",
  },
  {
    title: "Concept Clarification",
    prompt:
      "Can you explain how the sliding window technique works? I'm trying to solve LeetCode #3.",
  },
  {
    title: "Approach Validation",
    prompt:
      "For LeetCode #200 (Number of Islands), I'm thinking of using DFS. Is this a good approach?",
  },
  {
    title: "Time Complexity Help",
    prompt:
      "What's the time complexity of using a HashMap for LeetCode #1 (Two Sum)? Can it be improved?",
  },
];

type ChatMessage = Pick<ChatMessageData, "role" | "content">;

export default function Page() {
  const [messages, setMessages] = useState<ChatMessageData[]>([GREETING]);
  const [inputValue, setInputValue] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  // The saved conversation being shown; null until the first message is sent.
  const [activeChatId, setActiveChatId] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const conversationStarted = messages.length > 1;

  useEffect(() => {
    if (messages.length > 1 || isLoading) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isLoading]);

  useEffect(() => {
    if (!isLoading) inputRef.current?.focus();
  }, [isLoading]);

  // Pick up where the learner left off: reopen the most recent chat. This
  // runs after hydration so the server-rendered greeting still matches.
  useEffect(() => {
    const latest = getConversations()[0];
    if (!latest) return;
    setMessages([GREETING, ...latest.messages]);
    setActiveChatId(latest.id);
  }, []);

  // Autosave. While a reply streams, save only when a message is added, not on
  // every chunk; the finished reply is saved when loading ends.
  useEffect(() => {
    if (!activeChatId || messages.length <= 1) return;
    if (isLoading && messages.at(-1)?.role === "assistant") return;
    saveConversation(
      activeChatId,
      messages.filter((m) => m.id !== GREETING.id),
    );
  }, [messages, isLoading, activeChatId]);

  const sendPrompt = async (text: string) => {
    const content = text.trim();
    if (!content || isLoading) return;

    const userMessage: ChatMessageData = {
      id: messages.length + 1,
      role: "user",
      content,
    };
    if (!activeChatId) setActiveChatId(newConversationId());
    setMessages((prev) => [...prev, userMessage]);
    setInputValue("");
    setIsLoading(true);

    // The greeting is UI-only and is not sent to the model.
    const history: ChatMessage[] = messages
      .filter((m) => m.id !== GREETING.id)
      .map(({ role, content }) => ({ role, content }));
    history.push({ role: "user", content });

    const assistantId = userMessage.id + 1;
    const showText = (text: string) =>
      setMessages((prev) =>
        prev.some((m) => m.id === assistantId)
          ? prev.map((m) =>
              m.id === assistantId ? { ...m, content: text } : m,
            )
          : [...prev, { id: assistantId, role: "assistant", content: text }],
      );

    try {
      await streamChat(
        {
          messages: history,
          learnerContext: getLearnerContextForChat(),
          preferences: getPreferences(),
        },
        showText,
      );
    } catch (error) {
      console.error("Error calling chat API:", error);
      setMessages((prev) => {
        // Failed after text arrived: keep it, but flag it as incomplete.
        if (prev.some((m) => m.id === assistantId)) {
          return prev.map((m) =>
            m.id === assistantId ? { ...m, interrupted: true } : m,
          );
        }
        // Failed before any text: show the error as the reply.
        return [
          ...prev,
          {
            id: assistantId,
            role: "assistant",
            content:
              error instanceof Error && error.message.startsWith("Too many")
                ? error.message
                : CHAT_ERROR_MESSAGE,
          },
        ];
      });
    }
    setIsLoading(false);
  };

  // Starting over keeps the old conversation saved in the history.
  const handleReset = () => {
    setMessages([GREETING]);
    setActiveChatId(null);
    setInputValue("");
  };

  const handleSelectChat = (id: string) => {
    const chat = getConversation(id);
    if (!chat || isLoading) return;
    setMessages([GREETING, ...chat.messages]);
    setActiveChatId(chat.id);
    setInputValue("");
  };

  const handleDeleteChat = (id: string) => {
    deleteConversation(id);
    if (id === activeChatId) handleReset();
  };

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <ChatHeader />
      <StudySidebar
        onSelectProblem={(problem) => {
          setInputValue(problem);
          inputRef.current?.focus();
        }}
        onBuildPlan={() => sendPrompt(STUDY_PLAN_PROMPT)}
        chats={{
          activeId: activeChatId,
          disabled: isLoading,
          onSelect: handleSelectChat,
          onDelete: handleDeleteChat,
          onNew: handleReset,
        }}
      />

      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-8 px-6 pb-56 pt-8">
        <section className="flex flex-col items-center gap-2 pt-4 text-center">
          <h1 className="text-balance text-display-mobile font-bold md:text-display">
            DSA Study Bot
          </h1>
          <p className="max-w-prose text-pretty text-[16px] leading-[26px] text-muted-foreground">
            Get help understanding algorithms{" "}
            <span className="underline decoration-primary underline-offset-4">
              without
            </span>{" "}
            spoiling solutions
          </p>
        </section>

        <section
          aria-label="Study conversation"
          className="flex flex-col gap-6"
        >
          {messages.map((message) => (
            <Message key={message.id} message={message} />
          ))}
          {isLoading && messages.at(-1)?.role === "user" && <TypingIndicator />}
          <div ref={messagesEndRef} />
        </section>

        {!conversationStarted && (
          <section
            aria-label="Example questions"
            className="grid grid-cols-1 gap-4 md:grid-cols-2"
          >
            {EXAMPLE_PROMPTS.map(({ title, prompt }) => (
              <button
                key={title}
                type="button"
                onClick={() => {
                  setInputValue(prompt);
                  inputRef.current?.focus();
                }}
                className="flex flex-col gap-2 rounded-md border border-outline-variant bg-card p-4 text-left transition-colors duration-150 ease-out hover:bg-surface-container-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <h3 className="text-title font-semibold">{title}</h3>
                <p className="text-[14px] leading-[22px] text-muted-foreground">
                  &ldquo;{prompt}&rdquo;
                </p>
              </button>
            ))}
          </section>
        )}
      </main>

      <Composer
        ref={inputRef}
        value={inputValue}
        onChange={setInputValue}
        onSubmit={() => sendPrompt(inputValue)}
        onReset={handleReset}
        onBuildPlan={() => sendPrompt(STUDY_PLAN_PROMPT)}
        isLoading={isLoading}
        conversationStarted={conversationStarted}
      />
    </div>
  );
}
