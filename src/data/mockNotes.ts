import type { Category, Note } from "@/types/note";

export const SAMPLE_CATEGORIES: Category[] = [
  {
    id: "cat-devops-research",
    name: "DevOps Research",
    slug: "devops-research",
    description: "CI/CD, containers, cloud infrastructure, and research notes.",
    created_at: "2026-12-02T08:00:00Z",
  },
];

export const SAMPLE_NOTES: Note[] = [];

export interface QuickCommand {
  id: string;
  label: string;
  category: string;
  command: string;
}

export const QUICK_COMMANDS: QuickCommand[] = [];
