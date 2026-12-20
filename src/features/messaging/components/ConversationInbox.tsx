"use client";
import { CHAT_PRESENTATION } from "../shared/messaging.presentation";

import { useTranslations } from "next-intl";
import { List, ListItem } from "@astryxdesign/core/List";
import { Avatar } from "@astryxdesign/core/Avatar";
import { Badge } from "@astryxdesign/core/Badge";
import { TextInput } from "@astryxdesign/core/TextInput";
import { Selector } from "@astryxdesign/core/Selector";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { CHAT_FILTERS, CONVERSATION_KINDS } from "@/entities/messaging/messaging.constants";
import type { ChatDraft, ChatMessage, ChatThread } from "@/entities/messaging/messaging.types";
import { availableMessage } from "@/entities/messaging/messaging.preview";

export function ConversationInbox({
  threads,
  messages,
  drafts,
  openId,
  query,
  filter,
  onQuery,
  onFilter,
  onOpen,
}: {
  threads: ChatThread[];
  messages: ChatMessage[];
  drafts: Record<string, ChatDraft>;
  openId: string | null;
  query: string;
  filter: string;
  onQuery: (value: string) => void;
  onFilter: (value: string) => void;
  onOpen: (id: string) => void;
}) {
  const t = useTranslations("messaging");
  const preview = (thread: ChatThread) => {
    const last = messages.filter((item) => item.threadId === thread.id && !item.hidden).at(-1);
    return last ? (availableMessage(last) ? last.text || t("mediaMessage") : t("recalled")) : t("noMessages");
  };
  const rows = threads.filter(
    (thread) =>
      (filter === CHAT_FILTERS.ALL || (filter === CHAT_FILTERS.UNREAD ? thread.unread > 0 : thread.pinned)) &&
      `${thread.name} ${thread.context} ${preview(thread)}`
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  return (
    <aside className="flex min-w-0 flex-col gap-3 bg-surface p-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold">{t("conversations")}</h2>
        <Badge label={t("conversationCount", { count: threads.length })} variant="neutral" />
      </div>
      <TextInput
        label={t("searchPeople")}
        placeholder={t("searchPeople")}
        isLabelHidden
        size="sm"
        value={query}
        onChange={onQuery}
      />
      <Selector
        label={t("inboxFilter")}
        isLabelHidden
        size="sm"
        value={filter}
        onChange={onFilter}
        options={Object.values(CHAT_FILTERS).map((value) => ({ value, label: t(`filters.${value}`) }))}
      />
      {rows.length ? (
        <List hasDividers density={CHAT_PRESENTATION.DENSITY}>
          {rows.map((thread) => {
            const draft = drafts[thread.id];
            return (
              <ListItem
                key={thread.id}
                isSelected={openId === thread.id}
                label={thread.name}
                startContent={<Avatar name={thread.name} size="sm" />}
                onClick={() => onOpen(thread.id)}
                endContent={
                  thread.unread > 0 ? (
                    <Badge label={t("unreadCount", { count: thread.unread })} variant="info" />
                  ) : null
                }
                description={
                  <div className="flex min-w-0 flex-col gap-1 py-1">
                    <p className="line-clamp-1 text-xs text-fg-muted">
                      {draft?.text || draft?.media.length ? t("draftLabel") : preview(thread)}
                    </p>
                    <p className="text-xs text-fg-subtle">
                      {thread.kind === CONVERSATION_KINDS.CLASS
                        ? t("kinds.class", { count: thread.memberCount })
                        : t("kinds.direct", { context: thread.context })}
                      {thread.pinned ? `${t("separator")}${t("pinned")}` : null}
                      {thread.muted ? `${t("separator")}${t("muted")}` : null}
                    </p>
                  </div>
                }
              />
            );
          })}
        </List>
      ) : (
        <EmptyState title={t("noResults")} description={t("clearSearchHint")} />
      )}
    </aside>
  );
}
