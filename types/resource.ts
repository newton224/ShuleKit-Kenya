import type { SortValue, TermSlug } from "@/lib/taxonomy";

export type Resource = {
  id: string;
  title: string;
  slug: string;
  description: string;
  price: number;
  compare_at_price: number | null;
  term: TermSlug;
  year: number | null;
  cover_image: string | null;
  preview_path: string | null;
  file_format: string;
  file_size: number | null;
  includes: string[];
  curriculum_alignment: string | null;
  purchase_count: number;
  created_at: string;
  updated_at: string;
  category: { name: string; slug: string };
  grade: { name: string; slug: string; level: string };
  subject: { name: string; slug: string } | null;
};

export type ResourceFilters = {
  q?: string;
  grade?: string;
  level?: string;
  subject?: string;
  term?: string;
  category?: string;
  price?: "free" | "paid";
  min?: number;
  max?: number;
  sort: SortValue;
  page: number;
};

export type ResourceListResult =
  | { status: "ok"; items: Resource[]; total: number; page: number; pageSize: number }
  | { status: "unconfigured" }
  | { status: "error"; message: string };
