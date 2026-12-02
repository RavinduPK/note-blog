export interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  created_at: string;
}

export interface Note {
  id: string;
  title: string;
  slug: string;
  summary: string | null;
  content: string;
  category_id: string | null;
  tags: string[];
  is_pinned: boolean;
  attachment_urls: string[];
  user_id: string;
  created_at: string;
  updated_at: string;
  category?: Category | null;
}
