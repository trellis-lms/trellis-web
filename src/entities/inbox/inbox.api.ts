import { get, put } from "@/shared/api/http";
import { CURSOR_QUERY } from "@/shared/constants/pagination";
import { INBOX_API } from "./inbox.constants";
import type { InboxListParams, InboxPageDto, InboxReadUntil, InboxUnreadCount } from "./inbox.types";

export const inboxApi = {
  list: ({ first, unread, kind }: InboxListParams, after: string | undefined, signal?: AbortSignal) =>
    get<InboxPageDto>(INBOX_API.ITEMS, {
      params: { [CURSOR_QUERY.FIRST]: first, [CURSOR_QUERY.AFTER]: after, unread, kind },
      signal,
    }),

  unreadCount: (signal?: AbortSignal) => get<InboxUnreadCount>(INBOX_API.UNREAD_COUNT, { signal }),

  markRead: (itemId: string) => put<undefined>(INBOX_API.ITEM_READ, undefined, { pathParams: { itemId } }),

  /**
   * `at` is the `loadedAt` of the list on screen, passed on as it came: the server compares it with its
   * own arrival times, and a browser clock or a rounded stamp would mark too much or too little.
   */
  markReadUntil: (at: string) => put<undefined>(INBOX_API.READ_UNTIL, { at } satisfies InboxReadUntil),
};
