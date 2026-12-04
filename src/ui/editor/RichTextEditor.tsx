"use client";
import dynamic from "next/dynamic";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import type { RichTextEditorProps } from "./richText.types";
const Editor = dynamic(() => import("./RichTextEditorImpl").then((module) => module.RichTextEditorImpl), {
  ssr: false,
  loading: () => <Skeleton className="h-64 w-full rounded-control" />,
});
export function RichTextEditor(props: RichTextEditorProps) {
  return <Editor {...props} />;
}
