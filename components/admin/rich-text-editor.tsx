"use client";

import { useEffect, useRef } from "react";
import { EditorContent, useEditor, useEditorState, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { Placeholder } from "@tiptap/extensions";
import { Bold, Heading2, Heading3, Italic, Link2, List, ListOrdered, Quote, Redo2, Strikethrough, Underline, Undo2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { PROSE_CLASSES } from "@/components/app/prose";

// The page body editor. It only offers what the sanitiser keeps (lib/domain/rich-text.ts):
// headings 2–3, bold, italic, underline, strike, lists, quotes and links.
// `value` is only the starting content: the editor owns its content after that.
export function RichTextEditor({ value, onChange }: { value: string; onChange: (html: string) => void }) {
  const onChangeRef = useRef(onChange);
  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  // Created once (empty deps). Without deps, useEditor re-applies its options on every render,
  // and each keystroke re-renders the form, which drops keystrokes.
  const editor = useEditor({
    immediatelyRender: false, // rendered on the server first; avoid a hydration mismatch
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
        link: { openOnClick: false, autolink: true, defaultProtocol: "https" },
        codeBlock: false,
      }),
      Placeholder.configure({ placeholder: "Write the page content…" }),
    ],
    content: value,
    editorProps: {
      attributes: { class: cn(PROSE_CLASSES, "px-5 py-4"), "aria-label": "Page body", "data-testid": "rich-text-editor" },
    },
    onUpdate: ({ editor }) => onChangeRef.current(editor.getHTML()),
  }, []);

  return (
    <div className="overflow-hidden rounded-xl border bg-card shadow-xs focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/30">
      {editor ? <Toolbar editor={editor} /> : <div className="h-11 border-b bg-muted/40" />}
      <EditorContent editor={editor} />
    </div>
  );
}

function Toolbar({ editor }: { editor: Editor }) {
  const state = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      h2: e.isActive("heading", { level: 2 }),
      h3: e.isActive("heading", { level: 3 }),
      bold: e.isActive("bold"),
      italic: e.isActive("italic"),
      underline: e.isActive("underline"),
      strike: e.isActive("strike"),
      bullet: e.isActive("bulletList"),
      ordered: e.isActive("orderedList"),
      quote: e.isActive("blockquote"),
      link: e.isActive("link"),
      canUndo: e.can().undo(),
      canRedo: e.can().redo(),
    }),
  });

  function toggleLink() {
    if (state.link) {
      editor.chain().focus().unsetLink().run();
      return;
    }
    const url = window.prompt("Link address (https://…)");
    if (url) editor.chain().focus().extendMarkRange("link").setLink({ href: url }).run();
  }

  const c = () => editor.chain().focus();
  return (
    <div className="flex flex-wrap items-center gap-0.5 border-b bg-muted/40 px-2 py-1.5" role="toolbar" aria-label="Formatting">
      <Tool label="Heading" active={state.h2} onClick={() => c().toggleHeading({ level: 2 }).run()} icon={Heading2} />
      <Tool label="Subheading" active={state.h3} onClick={() => c().toggleHeading({ level: 3 }).run()} icon={Heading3} />
      <Divider />
      <Tool label="Bold" active={state.bold} onClick={() => c().toggleBold().run()} icon={Bold} />
      <Tool label="Italic" active={state.italic} onClick={() => c().toggleItalic().run()} icon={Italic} />
      <Tool label="Underline" active={state.underline} onClick={() => c().toggleUnderline().run()} icon={Underline} />
      <Tool label="Strikethrough" active={state.strike} onClick={() => c().toggleStrike().run()} icon={Strikethrough} />
      <Divider />
      <Tool label="Bulleted list" active={state.bullet} onClick={() => c().toggleBulletList().run()} icon={List} />
      <Tool label="Numbered list" active={state.ordered} onClick={() => c().toggleOrderedList().run()} icon={ListOrdered} />
      <Tool label="Quote" active={state.quote} onClick={() => c().toggleBlockquote().run()} icon={Quote} />
      <Tool label="Link" active={state.link} onClick={toggleLink} icon={Link2} />
      <span className="ml-auto flex">
        <Tool label="Undo" disabled={!state.canUndo} onClick={() => c().undo().run()} icon={Undo2} />
        <Tool label="Redo" disabled={!state.canRedo} onClick={() => c().redo().run()} icon={Redo2} />
      </span>
    </div>
  );
}

function Tool({ label, icon: Icon, active, disabled, onClick }: { label: string; icon: React.ComponentType<{ className?: string }>; active?: boolean; disabled?: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={active}
      disabled={disabled}
      onMouseDown={(e) => e.preventDefault()} // keep focus (and the cursor) in the editor
      onClick={onClick}
      className={cn(
        "grid size-8 place-items-center rounded-md text-muted-foreground transition hover:bg-background hover:text-foreground disabled:opacity-40",
        active && "bg-background text-primary shadow-xs",
      )}
    >
      <Icon className="size-4" />
    </button>
  );
}

function Divider() {
  return <span className="mx-1 h-5 w-px bg-border" />;
}
