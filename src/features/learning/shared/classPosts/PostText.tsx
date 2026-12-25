import { splitLinks } from "@/shared/lib/links";
import { cn } from "@/ui/lib/cn";

/** What the teacher typed, line breaks kept and web addresses turned into links. Never read as HTML. */
export function PostText({ text, className }: { text: string; className?: string | undefined }) {
  return (
    <p className={cn("text-sm leading-relaxed break-words whitespace-pre-wrap", className)}>
      {splitLinks(text).map((part, index) =>
        part.href ? (
          <a
            key={index}
            href={part.href}
            target="_blank"
            rel="noopener noreferrer nofollow"
            className="break-all text-fg-brand underline"
          >
            {part.text}
          </a>
        ) : (
          part.text
        ),
      )}
    </p>
  );
}
