import { useRef } from "react";
import { uploadProjectContentImage, resolveProjectContentImage } from "@/lib/project-content-image";
import { BlockNoteSchema, defaultBlockSpecs, type Block } from "@blocknote/core";
import { ko } from "@blocknote/core/locales";
import { useCreateBlockNote } from "@blocknote/react";
import { BlockNoteView } from "@blocknote/mantine";
import "@blocknote/mantine/style.css";
import "@blocknote/core/fonts/inter.css";

const schema = BlockNoteSchema.create({ blockSpecs: {
  paragraph: defaultBlockSpecs.paragraph,
  heading: defaultBlockSpecs.heading,
  bulletListItem: defaultBlockSpecs.bulletListItem,
  numberedListItem: defaultBlockSpecs.numberedListItem,
  checkListItem: defaultBlockSpecs.checkListItem,
  table: defaultBlockSpecs.table,
  image: defaultBlockSpecs.image,
}});

export function projectPlainText(value: unknown): string {
  if (Array.isArray(value)) return value.map(projectPlainText).filter(Boolean).join(" ");
  if (!value || typeof value !== "object") return "";
  const obj = value as Record<string, unknown>;
  if (typeof obj.text === "string") return obj.text;
  return [obj.content, obj.children, obj.rows, obj.cells].map(projectPlainText).filter(Boolean).join(" ");
}

export function ProjectContentEditor({ content, description, readonly, onChange, companyId, onUploading }: {
  companyId?: string;
  onUploading?: (busy: boolean) => void;
  content?: Block[] | null;
  description: string;
  readonly?: boolean;
  onChange?: (blocks: Block[]) => void;
}) {
  const pendingUploads = useRef(0);
  const editor = useCreateBlockNote({
    schema,
    resolveFileUrl: resolveProjectContentImage,
    uploadFile: async (file) => {
      if (!companyId) throw new Error("업체 정보가 없습니다.");
      pendingUploads.current += 1;
      onUploading?.(true);
      try { return await uploadProjectContentImage(companyId, file); }
      finally {
        pendingUploads.current -= 1;
        onUploading?.(pendingUploads.current > 0);
      }
    },
    dictionary: ko,
    initialContent: content?.length ? content as unknown as typeof schema.PartialBlock[] : description.split("\n").map(line => ({type: "paragraph" as const, content: line})),
  });
  return <BlockNoteView editor={editor} editable={!readonly} onChange={() => {
    if (!readonly) onChange?.(editor.document as unknown as Block[]);
  }} />;
}
