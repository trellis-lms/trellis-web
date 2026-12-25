"use client";
import { useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { TextArea } from "@astryxdesign/core/TextArea";
import { TextInput } from "@astryxdesign/core/TextInput";
import { POST_LIMITS, POST_STATES } from "@/entities/classPosts/classPosts.constants";
import { toPostText, validatePostText } from "@/entities/classPosts/classPosts.mappers";
import type { ClassPost, PostText } from "@/entities/classPosts/classPosts.types";
import { UnsavedGuard } from "@/features/learning/shared/UnsavedGuard";
import { fieldError } from "@/shared/lib/formStatus";
import type { ClassPickerProps } from "./ClassPicker";

const DIALOG_WIDTH = 640;
const DIALOG_MAX_HEIGHT = "88dvh";
const BODY_ROWS = 7;

type Props = {
  /** The post being edited; a new one without it. */
  post: ClassPost | undefined;
  /** The class the teacher writes from, chosen already for a new post. */
  classId: string;
  renderPicker: (props: ClassPickerProps) => ReactNode;
  /** Answers why the save was refused, or null once it is done. */
  onSave: (text: PostText, classIds: readonly string[], publish: boolean) => Promise<string | null>;
  onClose: () => void;
};

/** Writes a post or edits one. What was typed stays in the form when a save is refused. */
export function PostComposer({ post, classId, renderPicker, onSave, onClose }: Props) {
  const t = useTranslations("classPosts.compose");
  const [text, setText] = useState<PostText>({ title: post?.title ?? "", body: post?.body ?? "" }),
    [classIds, setClassIds] = useState([classId]),
    [isChecked, setChecked] = useState(false),
    [saving, setSaving] = useState<"draft" | "publish" | null>(null),
    [refusal, setRefusal] = useState<string | null>(null);
  const isPublished = post?.state === POST_STATES.PUBLISHED;
  const errors = validatePostText(text);
  const isDirty = text.title !== (post?.title ?? "") || text.body !== (post?.body ?? "");
  const hasTooManyClasses = classIds.length > POST_LIMITS.CLASSES;

  function close() {
    // A request in flight cannot be taken back, so the form stays until it answers.
    if (!saving) onClose();
  }
  async function save(publish: boolean) {
    setChecked(true);
    if (saving || errors.title || errors.body || !classIds.length || hasTooManyClasses) return;
    setSaving(publish ? "publish" : "draft");
    setRefusal(null);
    const reason = await onSave(toPostText(text), classIds, publish);
    setSaving(null);
    if (reason === null) onClose();
    else setRefusal(reason);
  }

  return (
    <Dialog
      isOpen
      onOpenChange={(open) => {
        if (!open) close();
      }}
      purpose="form"
      width={DIALOG_WIDTH}
      maxHeight={DIALOG_MAX_HEIGHT}
    >
      <UnsavedGuard isDirty={isDirty && !saving} />
      <DialogHeader
        title={t(post ? "editTitle" : "newTitle")}
        onOpenChange={(open) => {
          if (!open) close();
        }}
      />
      <form
        noValidate
        className="flex min-w-0 flex-col gap-4 p-4"
        onSubmit={(event) => {
          event.preventDefault();
          void save(!isPublished);
        }}
      >
        <TextInput
          label={t("title")}
          value={text.title}
          isRequired
          status={fieldError(
            isChecked && errors.title
              ? t(`errors.title.${errors.title}`, { max: POST_LIMITS.TITLE })
              : undefined,
          )}
          statusVariant="detached"
          onChange={(title) => setText((current) => ({ ...current, title }))}
        />
        <TextArea
          label={t("body")}
          description={t("bodyHint")}
          value={text.body}
          rows={BODY_ROWS}
          isRequired
          status={fieldError(
            isChecked && errors.body ? t(`errors.body.${errors.body}`, { max: POST_LIMITS.BODY }) : undefined,
          )}
          statusVariant="detached"
          onChange={(body) => setText((current) => ({ ...current, body }))}
        />
        {post ? null : renderPicker({ classId, value: classIds, onChange: setClassIds })}
        {isChecked && !classIds.length ? (
          <p role="alert" className="text-sm text-danger">
            {t("errors.noClass")}
          </p>
        ) : hasTooManyClasses ? (
          <p role="alert" className="text-sm text-danger">
            {t("errors.tooManyClasses", { max: POST_LIMITS.CLASSES })}
          </p>
        ) : null}
        <p className="text-xs text-fg-muted">{t(isPublished ? "editNote" : "publishNote")}</p>
        {refusal ? (
          <p role="alert" className="rounded-control bg-danger-subtle p-3 text-sm text-danger">
            {refusal}
          </p>
        ) : null}
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="ghost" label={t("cancel")} isDisabled={saving !== null} onClick={close} />
          {isPublished ? null : (
            <Button
              variant="secondary"
              label={t("saveDraft")}
              isLoading={saving === "draft"}
              isDisabled={saving === "publish"}
              onClick={() => void save(false)}
            />
          )}
          <Button
            variant="primary"
            type="submit"
            label={t(isPublished ? "save" : "publish")}
            isLoading={saving === "publish" || (isPublished && saving === "draft")}
            isDisabled={!isPublished && saving === "draft"}
          />
        </div>
      </form>
    </Dialog>
  );
}
