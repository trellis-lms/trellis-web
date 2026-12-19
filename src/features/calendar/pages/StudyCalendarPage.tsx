"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { TextInput } from "@astryxdesign/core/TextInput";
import { Icon } from "@astryxdesign/core/Icon";
import { ChevronLeft, ChevronRight, Plus, BookOpen, Clock, Check, Bell, ArrowRight } from "@/ui/icons/lucide";
import { cn } from "@/ui/lib/cn";
import { PageShell } from "@/ui/layout/PageShell";
import { APP_TIME_ZONE } from "@/shared/constants/time";
import {
  BASE_MONDAY,
  CALENDAR_EVENTS,
  CALENDAR_KINDS,
  DAY_MS,
  DEMO_TODAY_INDEX,
  HOUR_LABELS,
  KIND_DOTS,
  KIND_STYLES,
  LONG_EVENT_SPAN,
  WEEK_DAYS,
  type CalendarEvent,
  type CalendarKind,
} from "../model/calendar.fixtures";

const DATE_FORMAT_0: Intl.DateTimeFormatOptions = { month: "long", year: "numeric" };
const DATE_FORMAT_1: Intl.DateTimeFormatOptions = { weekday: "narrow" };
const DATE_FORMAT_2: Intl.DateTimeFormatOptions = { day: "numeric" };
const DATE_FORMAT_3: Intl.DateTimeFormatOptions = { day: "numeric", month: "long", year: "numeric" };
const DATE_FORMAT_4: Intl.DateTimeFormatOptions = { weekday: "short" };
const DATE_FORMAT_5: Intl.DateTimeFormatOptions = { weekday: "long", day: "numeric", month: "long" };
const DATE_FORMAT_6: Intl.DateTimeFormatOptions = { weekday: "short", day: "numeric" };
const CALENDAR_VIEWS = ["month", "week"] as const;

export function StudyCalendarPage() {
  const t = useTranslations("calendar");
  const locale = useLocale();
  const [week, setWeek] = useState(0);
  const [view, setView] = useState<"week" | "month">("week");
  const [filters, setFilters] = useState<CalendarKind[]>([...CALENDAR_KINDS]);
  const [selected, setSelected] = useState<CalendarEvent | null>(null);
  const [completed, setCompleted] = useState<string[]>([]);
  const [adding, setAdding] = useState(false);
  const [title, setTitle] = useState("");
  const [newDay, setNewDay] = useState(DEMO_TODAY_INDEX);
  const [added, setAdded] = useState<(CalendarEvent & { week: number })[]>([]);
  const [reviewed, setReviewed] = useState(false);
  const dates = Array.from(
    { length: WEEK_DAYS },
    (_, day) => new Date(BASE_MONDAY.getTime() + (week * WEEK_DAYS + day) * DAY_MS),
  );
  const format = (date: Date, options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(locale, { ...options, timeZone: APP_TIME_ZONE }).format(date);
  const firstDate = dates[0] ?? BASE_MONDAY;
  const lastDate = dates[6] ?? BASE_MONDAY;
  const events = [
    ...(week === 0 ? CALENDAR_EVENTS : []),
    ...added.filter((event) => event.week === week),
  ].filter((event) => filters.includes(event.kind));
  const monthStart = new Date(Date.UTC(firstDate.getUTCFullYear(), firstDate.getUTCMonth(), 1, 5));
  const leadingDays = (monthStart.getUTCDay() + 6) % WEEK_DAYS;
  const monthDays = Array.from(
    { length: 42 },
    (_, index) => new Date(monthStart.getTime() + (index - leadingDays) * DAY_MS),
  );
  const toggle = (kind: CalendarKind) =>
    setFilters((current) =>
      current.includes(kind) ? current.filter((item) => item !== kind) : [...current, kind],
    );
  const save = () => {
    setAdded((current) => [
      ...current,
      {
        id: `custom-${Date.now()}`,
        week,
        day: newDay,
        kind: "practice",
        title: "reading",
        customTitle: title.trim() || t("newTitle"),
        time: "19:00 – 20:00",
        placement: "row-start-21 row-span-2",
      },
    ]);
    setFilters((current) => (current.includes("practice") ? current : [...current, "practice"]));
    setAdding(false);
    setTitle("");
  };
  const eventButton = (event: CalendarEvent) => (
    <Button
      key={event.id}
      label={event.customTitle || t(event.title)}
      variant="ghost"
      onClick={() => setSelected(event)}
      className={cn(
        "h-full w-full items-start justify-start overflow-hidden rounded-control px-2.5 py-1.5 text-left",
        KIND_STYLES[event.kind],
        completed.includes(event.id) && "opacity-50",
      )}
    >
      <span className="flex min-w-0 flex-col gap-0.5 text-left whitespace-normal text-fg">
        <span className="flex items-center gap-1 text-xs font-semibold whitespace-nowrap text-fg-muted tabular-nums">
          {completed.includes(event.id) && <Icon icon={Check} size="xsm" />}
          {event.time}
        </span>
        <span className="line-clamp-2 text-xs leading-snug font-semibold">
          {event.customTitle || t(event.title)}
        </span>
        {event.placement.includes(LONG_EVENT_SPAN) && (
          <span className="truncate text-xs font-normal text-fg-muted">{t(`${event.title}Sub`)}</span>
        )}
      </span>
    </Button>
  );

  return (
    <>
      <PageShell
        title={t("title")}
        description={t("subtitle")}
        actions={
          <Button
            variant="primary"
            label={t("add")}
            icon={<Icon icon={Plus} size="sm" />}
            onClick={() => setAdding(true)}
          />
        }
      >
        <div className="grid items-start gap-7 2xl:grid-cols-[14rem_minmax(0,1fr)]">
          <aside className="hidden space-y-7 2xl:block">
            <section className="rounded-card border border-border bg-surface p-4">
              <h2 className="mb-4 text-sm font-semibold">{format(firstDate, DATE_FORMAT_0)}</h2>
              <div className="grid grid-cols-7 gap-y-1 text-center">
                {dates.map((date) => (
                  <span key={date.toISOString()} className="py-1 text-xs text-fg-subtle">
                    {format(date, DATE_FORMAT_1)}
                  </span>
                ))}
                {monthDays.map((date, index) => (
                  <Button
                    key={index}
                    size="sm"
                    variant={date.getUTCDate() === 16 && week === 0 ? "primary" : "ghost"}
                    label={String(date.getUTCDate())}
                    className="h-7 min-w-0 px-0 text-xs"
                    onClick={() => {
                      setWeek(Math.floor((date.getTime() - BASE_MONDAY.getTime()) / DAY_MS / WEEK_DAYS));
                    }}
                  />
                ))}
              </div>
            </section>
            <section>
              <h2 className="mb-3 text-sm font-semibold">{t("filters")}</h2>
              <div className="flex flex-col gap-1">
                {CALENDAR_KINDS.map((kind) => (
                  <Button
                    key={kind}
                    variant="ghost"
                    label={t(kind)}
                    onClick={() => toggle(kind)}
                    aria-pressed={filters.includes(kind)}
                    className="justify-start px-0"
                    icon={
                      <span
                        className={cn(
                          "grid size-4 place-items-center rounded border",
                          filters.includes(kind)
                            ? `${KIND_DOTS[kind]} border-transparent text-on-brand`
                            : "border-border bg-surface",
                        )}
                      >
                        {filters.includes(kind) && <Icon icon={Check} size="xsm" />}
                      </span>
                    }
                  />
                ))}
              </div>
            </section>
            <section className="border-t border-border pt-5">
              <p className="flex items-center justify-between text-sm font-medium">
                {t("goal")}
                <span className="text-fg-brand">{t("weekly")}</span>
              </p>
              <p className="mt-4 text-sm text-fg-muted">{t("goalText")}</p>
              <div className="mt-3 h-1.5 overflow-hidden rounded-control bg-border">
                <div className="h-full w-3/5 rounded-control bg-brand" />
              </div>
              <p className="mt-3 text-xs leading-relaxed text-fg-subtle">{t("hint")}</p>
            </section>
          </aside>
          <section className="min-w-0">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-card border border-success/20 bg-tint-mint/40 px-5 py-4">
              <div className="flex items-center gap-3">
                <span className="rounded-control bg-tint-mint p-2 text-success">
                  <Icon icon={BookOpen} size="md" />
                </span>
                <div>
                  <p className="text-sm font-semibold">{reviewed ? t("reviewDone") : t("due")}</p>
                  <p className="mt-1 text-xs text-fg-muted">{t("dueSub")}</p>
                </div>
              </div>
              <Button
                variant="ghost"
                label={reviewed ? t("completed") : t("reviewAction")}
                endContent={<Icon icon={reviewed ? Check : ArrowRight} size="sm" />}
                onClick={() => setReviewed(true)}
                isDisabled={reviewed}
              />
            </div>
            <div>
              <header className="flex flex-wrap items-center justify-between gap-4 px-1 pb-4">
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    label={t("prev")}
                    isIconOnly
                    variant="ghost"
                    icon={<Icon icon={ChevronLeft} size="sm" />}
                    onClick={() => setWeek((value) => value - 1)}
                  />
                  <Button
                    label={t("next")}
                    isIconOnly
                    variant="ghost"
                    icon={<Icon icon={ChevronRight} size="sm" />}
                    onClick={() => setWeek((value) => value + 1)}
                  />
                  <Button label={t("today")} variant="secondary" size="sm" onClick={() => setWeek(0)} />
                  <h2 className="ml-2 text-lg font-semibold text-fg-brand">
                    {format(firstDate, DATE_FORMAT_2)} – {format(lastDate, DATE_FORMAT_3)}
                  </h2>
                </div>
                <div className="flex rounded-control bg-canvas p-1">
                  {CALENDAR_VIEWS.map((mode) => (
                    <Button
                      key={mode}
                      label={t(mode)}
                      size="sm"
                      variant={view === mode ? "secondary" : "ghost"}
                      onClick={() => setView(mode)}
                      aria-pressed={view === mode}
                    />
                  ))}
                </div>
              </header>
              <div className="overflow-x-auto rounded-card border border-border">
                {view === "week" ? (
                  <div className="min-w-[44rem]">
                    <div className="grid grid-cols-[3.5rem_repeat(7,minmax(0,1fr))] border-b border-border bg-surface-sunken">
                      <div />
                      {dates.map((date, day) => (
                        <div
                          key={day}
                          className={cn(
                            "border-l border-border py-3 text-center",
                            week === 0 && day === DEMO_TODAY_INDEX && "bg-brand/5",
                          )}
                        >
                          <p className="text-xs font-semibold text-fg-muted uppercase">
                            {format(date, DATE_FORMAT_4)}
                          </p>
                          <p
                            className={cn(
                              "mx-auto my-1.5 grid size-9 place-items-center rounded-full text-xl font-semibold",
                              week === 0 && day === DEMO_TODAY_INDEX && "bg-brand text-on-brand",
                            )}
                          >
                            {format(date, DATE_FORMAT_2)}
                          </p>
                          <p className="text-xs text-fg-subtle">
                            {t("sessions", { count: events.filter((event) => event.day === day).length })}
                          </p>
                        </div>
                      ))}
                    </div>
                    <div className="grid grid-cols-[3.5rem_repeat(7,minmax(0,1fr))]">
                      <div>
                        {HOUR_LABELS.map((hour) => (
                          <p
                            key={hour}
                            className="h-20 border-b border-border px-2 pt-1 text-xs text-fg-subtle tabular-nums"
                          >
                            {hour}
                          </p>
                        ))}
                      </div>
                      {dates.map((_, day) => (
                        <div
                          key={day}
                          className={cn(
                            "relative grid auto-rows-10 grid-cols-1 border-l border-border",
                            week === 0 && day === DEMO_TODAY_INDEX && "bg-brand/5",
                          )}
                        >
                          <div className="pointer-events-none absolute inset-0">
                            {HOUR_LABELS.map((hour) => (
                              <div key={hour} className="h-20 border-b border-border">
                                <div className="h-10 border-b border-dashed border-border/60" />
                              </div>
                            ))}
                          </div>
                          {events
                            .filter((event) => event.day === day)
                            .map((event) => (
                              <div key={event.id} className={cn("z-base col-start-1 p-1", event.placement)}>
                                {eventButton(event)}
                              </div>
                            ))}
                          <div className="row-start-22 h-10" />
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="grid min-w-[48rem] grid-cols-7">
                    {monthDays.map((date, index) => (
                      <section key={index} className="min-h-32 border-r border-b border-border p-2">
                        <p className="mb-2 text-sm font-medium">{format(date, DATE_FORMAT_2)}</p>
                        {date.getTime() >= firstDate.getTime() &&
                          date.getTime() <= lastDate.getTime() + DAY_MS &&
                          events
                            .filter(
                              (event) =>
                                format(dates[event.day] ?? BASE_MONDAY, DATE_FORMAT_2) ===
                                format(date, DATE_FORMAT_2),
                            )
                            .map((event) => (
                              <div key={event.id} className="mb-1 h-20">
                                {eventButton(event)}
                              </div>
                            ))}
                      </section>
                    ))}
                  </div>
                )}
              </div>
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3 px-1 text-xs text-fg-muted">
              <div className="flex flex-wrap items-center gap-1">
                {CALENDAR_KINDS.map((kind) => (
                  <Button
                    key={kind}
                    variant="ghost"
                    size="sm"
                    label={t(kind)}
                    onClick={() => toggle(kind)}
                    aria-pressed={filters.includes(kind)}
                    endContent={
                      <span className="font-semibold text-fg">
                        {events.filter((event) => event.kind === kind).length}
                      </span>
                    }
                    icon={
                      <span
                        className={cn(
                          "size-2 rounded-full",
                          KIND_DOTS[kind],
                          !filters.includes(kind) && "opacity-30",
                        )}
                      />
                    }
                  />
                ))}
              </div>
              <span className="text-fg-subtle">
                {t("sessions", { count: events.length })} · {t("timezone")}
              </span>
            </div>
          </section>
        </div>
      </PageShell>
      <Dialog
        isOpen={Boolean(selected)}
        onOpenChange={(open) => {
          if (!open) setSelected(null);
        }}
      >
        <DialogHeader
          title={selected ? selected.customTitle || t(selected.title) : t("details")}
          onOpenChange={() => setSelected(null)}
        />
        <div className="space-y-5 p-6">
          {selected && (
            <>
              <p className="text-sm text-fg-muted">
                {format(dates[selected.day] ?? BASE_MONDAY, DATE_FORMAT_5)}
              </p>
              <p className="flex items-center gap-2">
                <Icon icon={Clock} size="sm" />
                {selected.time}
              </p>
              <p className="flex items-center gap-2 text-sm text-fg-muted">
                <Icon icon={Bell} size="sm" />
                {t("reminder")}
              </p>
              <Button
                variant="primary"
                label={completed.includes(selected.id) ? t("completed") : t("complete")}
                isDisabled={completed.includes(selected.id)}
                onClick={() => setCompleted((current) => [...current, selected.id])}
              />
            </>
          )}
        </div>
      </Dialog>
      <Dialog isOpen={adding} onOpenChange={setAdding} purpose="form">
        <DialogHeader title={t("add")} onOpenChange={setAdding} />
        <div className="space-y-5 p-6">
          <TextInput label={t("eventTitle")} value={title} onChange={setTitle} placeholder={t("newTitle")} />
          <p className="text-sm font-medium">{t("chooseDay")}</p>
          <div className="flex flex-wrap gap-1">
            {dates.map((date, day) => (
              <Button
                key={day}
                size="sm"
                variant={newDay === day ? "primary" : "secondary"}
                label={format(date, DATE_FORMAT_6)}
                onClick={() => setNewDay(day)}
              />
            ))}
          </div>
          <p className="text-sm text-fg-muted">{t("addHint")}</p>
          <Button variant="primary" label={t("save")} onClick={save} />
        </div>
      </Dialog>
    </>
  );
}
