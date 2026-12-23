"use client";
import { useState } from "react";
import type { ClassView } from "@/entities/classes/classes.types";
import { useRouter } from "@/i18n/navigation";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { LiveClassDetail } from "./LiveClassDetail";
import { LiveClassEditor } from "./LiveClassEditor";
import { LiveClassList } from "./LiveClassList";

type Editor = { open: false } | { open: true; teachingClass?: ClassView };

/** The teacher's classes on the server: the list, or one class, and the form to make or edit one. */
export function LiveClassesPage({
  classId,
  opensEditor = false,
}: {
  classId?: string;
  opensEditor?: boolean;
}) {
  const router = useRouter();
  const [editor, setEditor] = useState<Editor>(opensEditor ? { open: true } : { open: false });
  function closeEditor() {
    setEditor({ open: false });
    // Otherwise a reload would open the form again.
    if (opensEditor) router.replace(STUDIO_ROUTES.studioCohorts);
  }
  return (
    <>
      {classId ? (
        <LiveClassDetail
          classId={classId}
          onEdit={(teachingClass) => setEditor({ open: true, teachingClass })}
        />
      ) : (
        <LiveClassList onCreate={() => setEditor({ open: true })} />
      )}
      {editor.open ? (
        // A fresh form per class, opened at the version shown.
        <LiveClassEditor
          key={editor.teachingClass ? `${editor.teachingClass.id}:${editor.teachingClass.version}` : "new"}
          teachingClass={editor.teachingClass}
          onClose={closeEditor}
        />
      ) : null}
    </>
  );
}
