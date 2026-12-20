"use client";
import { CHAT_PRESENTATION } from "../shared/messaging.presentation";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  ChatMessage as ChatMessageView,
  ChatMessageBubble,
  ChatMessageMetadata,
} from "@astryxdesign/core/Chat";
import { Avatar } from "@astryxdesign/core/Avatar";
import { DropdownMenu } from "@astryxdesign/core/DropdownMenu";
import { Button } from "@astryxdesign/core/Button";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Icon } from "@astryxdesign/core/Icon";
import { Bookmark, MoreHorizontal } from "@/ui/icons/lucide";
import {
  CHAT_ACTIONS,
  CHAT_ERRORS,
  CHAT_REACTIONS,
  CHAT_REACTION_SYMBOLS,
  MEDIA_KINDS,
  MESSAGE_SENDERS,
  MESSAGE_STATES,
} from "@/entities/messaging/messaging.constants";
import { availableMessage, canReviseMessage } from "@/entities/messaging/messaging.preview";
import type { ChatMedia, ChatMessage, ChatThread } from "@/entities/messaging/messaging.types";
import { formatDateTime, formatTime, formatNumber } from "@/shared/lib/format";
import type { MessagingController } from "../hooks/useMessaging";
import type { MessageDialogAction } from "./MessageActionDialog";
import { MessageMedia } from "./MessageMedia";

export function MessageRow({
  message,
  thread,
  messages,
  now,
  chat,
  onReply,
  onAction,
  onPreview,
}: {
  message: ChatMessage;
  thread: ChatThread;
  messages: ChatMessage[];
  now: string;
  chat: MessagingController;
  onReply: (id: string) => void;
  onAction: (kind: MessageDialogAction, id: string) => void;
  onPreview: (item: ChatMedia) => void;
}) {
  const t = useTranslations("messaging");
  const locale = useLocale();
  const [copiedText, setCopiedText] = useState<string | null>(null);
  const self = message.sender === MESSAGE_SENDERS.SELF;
  const available = availableMessage(message);
  const pending = message.state === MESSAGE_STATES.SENDING || message.state === MESSAGE_STATES.ERROR;
  const revisable = canReviseMessage(message, now);
  const reply = messages.find((item) => item.id === message.replyToId);
  const status =
    !thread.receiptsEnabled && message.state === MESSAGE_STATES.READ
      ? MESSAGE_STATES.DELIVERED
      : message.state;
  const quote = reply && availableMessage(reply) ? reply.text || t("mediaMessage") : t("quoteUnavailable");
  return (
    <ChatMessageView
      sender={self ? CHAT_PRESENTATION.SELF : CHAT_PRESENTATION.PEER}
      avatar={self ? undefined : <Avatar name={message.authorName} size="sm" />}
      name={<span className="sr-only">{self ? t("you") : message.authorName}</span>}
    >
      <ChatMessageBubble
        className={
          message.media.length &&
          !message.text &&
          message.media.every((item) => item.kind === MEDIA_KINDS.STICKER)
            ? CHAT_PRESENTATION.STICKER_BUBBLE
            : self
              ? CHAT_PRESENTATION.SELF_BUBBLE
              : CHAT_PRESENTATION.PEER_BUBBLE
        }
        width="100%"
        variant={
          !message.text &&
          message.media.length &&
          message.media.every((item) => item.kind === MEDIA_KINDS.STICKER)
            ? "ghost"
            : "filled"
        }
        metadata={
          <ChatMessageMetadata
            timestamp={
              <time
                className="whitespace-nowrap"
                dateTime={message.createdAt}
                title={formatDateTime(message.createdAt, locale)}
              >
                {formatTime(message.createdAt, locale)}
              </time>
            }
            className="flex-wrap gap-1 whitespace-nowrap"
            status={self && available ? status : undefined}
            footer={
              available && message.state !== MESSAGE_STATES.SENDING ? (
                <div className="flex items-center gap-1">
                  {message.editedAt && available ? t("edited") : null}
                  {available ? (
                    <>
                      <div className="flex flex-wrap items-center justify-end gap-2">
                        {message.saved ? (
                          <span className="flex items-center gap-1 text-xs text-fg-muted">
                            <Icon icon={Bookmark} size="xsm" />
                            {t("saved")}
                          </span>
                        ) : null}
                        {message.state === MESSAGE_STATES.ERROR ? (
                          <div className="flex flex-wrap gap-2">
                            <Button
                              variant="secondary"
                              size="sm"
                              label={t("retry")}
                              onClick={() => chat.retry(message.id)}
                            />
                            <Button
                              variant="ghost"
                              size="sm"
                              label={t("actions.hide")}
                              onClick={() => onAction(CHAT_ACTIONS.HIDE, message.id)}
                            />
                          </div>
                        ) : !pending ? (
                          <DropdownMenu
                            presentation="adaptive"
                            alignment={CHAT_PRESENTATION.MENU_ALIGNMENT}
                            renderTrigger={(props) => (
                              <IconButton
                                {...props}
                                variant="ghost"
                                size="sm"
                                icon={<Icon icon={MoreHorizontal} size="sm" />}
                                label={t("messageActions", { name: self ? t("you") : message.authorName })}
                                tooltip={t("messageMenu")}
                              />
                            )}
                            items={[
                              { label: t("reply"), onClick: () => onReply(message.id) },
                              ...Object.values(CHAT_REACTIONS).map((reaction) => ({
                                label: t(`reactions.${reaction}`),
                                onClick: () =>
                                  chat.execute({ kind: CHAT_ACTIONS.REACT, messageId: message.id, reaction }),
                              })),
                              {
                                label: t(message.saved ? "unsave" : "save"),
                                onClick: () =>
                                  chat.execute({ kind: CHAT_ACTIONS.SAVE, messageId: message.id }),
                              },
                              ...(message.text
                                ? [
                                    {
                                      label: t("copy"),
                                      onClick: async () => {
                                        try {
                                          await navigator.clipboard.writeText(message.text);
                                          setCopiedText(message.text);
                                        } catch {
                                          chat.setError(CHAT_ERRORS.CLIPBOARD);
                                        }
                                      },
                                    },
                                  ]
                                : []),
                              ...(self
                                ? [
                                    ...(message.text
                                      ? [
                                          {
                                            label: t("actions.edit"),
                                            isDisabled: !revisable,
                                            description: !revisable ? t("recallPolicy") : undefined,
                                            onClick: () => onAction(CHAT_ACTIONS.EDIT, message.id),
                                          },
                                        ]
                                      : []),
                                    {
                                      label: t("actions.recall"),
                                      isDisabled: !revisable,
                                      description: !revisable ? t("recallPolicy") : undefined,
                                      onClick: () => onAction(CHAT_ACTIONS.RECALL, message.id),
                                    },
                                  ]
                                : []),
                              {
                                label: t("actions.hide"),
                                onClick: () => onAction(CHAT_ACTIONS.HIDE, message.id),
                              },
                            ]}
                          />
                        ) : null}
                      </div>
                    </>
                  ) : null}
                </div>
              ) : undefined
            }
          />
        }
      >
        <div className="flex max-w-full min-w-0 flex-col gap-2 break-words">
          {available ? (
            <>
              {message.replyToId ? (
                <blockquote className="line-clamp-2 max-w-full border-l-2 border-brand pl-3 text-xs text-fg-muted">
                  {quote}
                </blockquote>
              ) : null}
              {message.text ? (
                <p className="text-sm leading-normal whitespace-pre-wrap">{message.text}</p>
              ) : null}
              {message.media.map((media) => (
                <MessageMedia key={media.id} media={media} onPreview={onPreview} />
              ))}
              {message.reactions.length ? (
                <div className="flex flex-wrap gap-2">
                  {message.reactions.map((reaction) => (
                    <Button
                      key={reaction.code}
                      size="sm"
                      variant={reaction.mine ? "primary" : "secondary"}
                      label={t("reactionCount", {
                        reaction: CHAT_REACTION_SYMBOLS[reaction.code],
                        count: formatNumber(reaction.others + Number(reaction.mine), locale),
                      })}
                      onClick={() =>
                        chat.execute({
                          kind: CHAT_ACTIONS.REACT,
                          messageId: message.id,
                          reaction: reaction.code,
                        })
                      }
                    />
                  ))}
                </div>
              ) : null}

              {copiedText && copiedText === message.text ? (
                <p role="status" className="text-xs text-fg-muted">
                  {t("copied")}
                </p>
              ) : null}
            </>
          ) : (
            <p className="text-sm text-fg-muted italic">{t("recalled")}</p>
          )}
        </div>
      </ChatMessageBubble>
    </ChatMessageView>
  );
}
