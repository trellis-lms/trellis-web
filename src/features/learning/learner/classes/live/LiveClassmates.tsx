"use client";
import { useDeferredValue, useState } from "react";
import { useTranslations } from "next-intl";
import { Avatar } from "@astryxdesign/core/Avatar";
import { Button } from "@astryxdesign/core/Button";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { TextInput } from "@astryxdesign/core/TextInput";
import { useMyClassmates } from "@/entities/classes/classes.queries";
import { useCursorPages } from "@/shared/hooks/useCursorPages";
import { CursorPager } from "@/shared/pagination/CursorPager";

/** The names in a class, the student's own included, a page at a time and searchable. */
export function LiveClassmates({ classId }: { classId: string }) {
  const t = useTranslations("learnerClasses");
  const [search, setSearch] = useState("");
  const q = useDeferredValue(search.trim());
  const classmates = useMyClassmates(classId, q);
  const { items, ...pager } = useCursorPages(classmates, q);

  return (
    <section className="min-w-0 space-y-3" aria-labelledby="classmates">
      <h2 id="classmates" className="text-lg font-semibold">
        {t("detail.classmatesTitle")}
      </h2>
      <TextInput
        label={t("detail.classmatesSearch")}
        isLabelHidden
        placeholder={t("detail.classmatesSearch")}
        value={search}
        onChange={setSearch}
        hasClear
      />
      {classmates.isPending ? (
        <Skeleton height={160} />
      ) : !items ? (
        <Button
          variant="secondary"
          size="sm"
          label={t("live.retry")}
          onClick={() => void classmates.refetch()}
        />
      ) : items.length ? (
        <>
          <ul className="divide-y divide-border overflow-hidden rounded-card border border-border bg-surface">
            {items.map((name, index) => (
              <li key={`${name}:${index}`} className="flex min-w-0 items-center gap-3 px-4 py-3">
                <Avatar name={name} size="sm" />
                <span className="truncate text-sm">{name}</span>
              </li>
            ))}
          </ul>
          <CursorPager pager={pager} />
        </>
      ) : (
        <p className="text-sm text-fg-muted">{t("detail.classmatesNone")}</p>
      )}
    </section>
  );
}
