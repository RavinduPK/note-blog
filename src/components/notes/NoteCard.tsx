import type { Note } from "@/types/note";

export function NoteCard({ note }: { note: Note }) {
  return (
    <article className="rounded-lg border border-slate-800 p-4">
      <h2 className="font-semibold">{note.title}</h2>
    </article>
  );
}
