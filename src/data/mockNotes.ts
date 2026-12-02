import type { Category, Note } from "@/types/note";

export const SAMPLE_CATEGORIES: Category[] = [];

export const SAMPLE_NOTES: Note[] = [];

export interface QuickCommand {
  id: string;
  label: string;
  category: string;
  command: string;
}

export const QUICK_COMMANDS: QuickCommand[] = [];
