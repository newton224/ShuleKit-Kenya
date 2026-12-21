import {
  BookOpenCheck,
  CalendarRange,
  ClipboardCheck,
  FileText,
  Layers,
  NotebookPen,
  NotebookText,
  PencilRuler,
  RotateCcw,
  Shapes,
  type LucideIcon,
} from "lucide-react";

const icons: Record<string, LucideIcon> = {
  lesson: NotebookPen,
  scheme: CalendarRange,
  exam: FileText,
  revision: RotateCcw,
  marking: ClipboardCheck,
  notes: NotebookText,
  worksheet: PencilRuler,
  guide: BookOpenCheck,
  activity: Shapes,
  other: Layers,
};

export const ICON_OPTIONS: { key: string; label: string }[] = [
  { key: "lesson", label: "Lesson plan" },
  { key: "scheme", label: "Calendar / scheme" },
  { key: "exam", label: "Paper / exam" },
  { key: "revision", label: "Revision" },
  { key: "marking", label: "Marking / checklist" },
  { key: "notes", label: "Notes" },
  { key: "worksheet", label: "Worksheet" },
  { key: "guide", label: "Guide / book" },
  { key: "activity", label: "Activity" },
  { key: "other", label: "General" },
];

export function CategoryIcon({ icon, className = "size-6" }: { icon: string; className?: string }) {
  const Icon = icons[icon] ?? Layers;
  return <Icon className={className} aria-hidden="true" />;
}
