import { sanitizeRichText } from "@/lib/domain/rich-text";
import { cn } from "@/lib/utils";
import { PROSE_CLASSES } from "./prose";

/** Shows a page body (server only). HTML is cleaned on save; we clean it again here in case it came from elsewhere. */
export function RichText({ html, className }: { html: string; className?: string }) {
  return <div className={cn(PROSE_CLASSES, className)} dangerouslySetInnerHTML={{ __html: sanitizeRichText(html) }} />;
}
