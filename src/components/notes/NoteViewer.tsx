export function NoteViewer({ content }: { content: string }) {
  return <div className="prose prose-invert max-w-none">{content}</div>;
}
