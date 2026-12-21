/**
 * CBC taxonomy: learning levels, grades, resource types, terms and learning areas.
 *
 * This is the single source of truth for the filter UI. The same slugs are
 * seeded into the database (supabase/seed) so administrators can add, rename
 * or retire levels, grades and subjects without code changes when the
 * curriculum evolves.
 */

export type LevelSlug =
  | "pre-primary"
  | "lower-primary"
  | "upper-primary"
  | "junior-school"
  | "senior-school";

export type Level = {
  slug: LevelSlug;
  name: string;
  gradeRange: string;
  description: string;
  grades: { slug: string; name: string }[];
};

const g = (n: number) => ({ slug: `grade-${n}`, name: `Grade ${n}` });

export const levels: Level[] = [
  {
    slug: "pre-primary",
    name: "Pre-Primary",
    gradeRange: "PP1 – PP2",
    description: "Early years learning through play, language, number and creative activities.",
    grades: [
      { slug: "pp1", name: "PP1" },
      { slug: "pp2", name: "PP2" },
    ],
  },
  {
    slug: "lower-primary",
    name: "Lower Primary",
    gradeRange: "Grade 1 – 3",
    description: "Foundational literacy, numeracy and environmental learning.",
    grades: [g(1), g(2), g(3)],
  },
  {
    slug: "upper-primary",
    name: "Upper Primary",
    gradeRange: "Grade 4 – 6",
    description: "Broader learning areas building towards the end of primary school.",
    grades: [g(4), g(5), g(6)],
  },
  {
    slug: "junior-school",
    name: "Junior School",
    gradeRange: "Grade 7 – 9",
    description: "Integrated learning areas and the first steps towards career pathways.",
    grades: [g(7), g(8), g(9)],
  },
  {
    slug: "senior-school",
    name: "Senior School",
    gradeRange: "Grade 10 – 12",
    description: "Pathway-based learning in STEM, social sciences, and arts and sports.",
    grades: [g(10), g(11), g(12)],
  },
];

export const allGrades = levels.flatMap((l) => l.grades.map((gr) => ({ ...gr, level: l.slug })));

export const gradeBySlug = (slug: string) => allGrades.find((x) => x.slug === slug);
export const levelBySlug = (slug: string) => levels.find((l) => l.slug === slug);

/** Resource types. `icon` keys are resolved in components/category-icon.tsx */
export type CategoryDef = {
  slug: string;
  name: string;
  description: string;
  icon: string;
};

export const categories: CategoryDef[] = [
  { slug: "lesson-plans", name: "Lesson Plans", description: "Ready-to-adapt plans for classroom delivery.", icon: "lesson" },
  { slug: "schemes-of-work", name: "Schemes of Work", description: "Term-long planning aligned to strands and sub-strands.", icon: "scheme" },
  { slug: "exams", name: "Exam Papers", description: "Assessment papers for end-of-term and end-of-year use.", icon: "exam" },
  { slug: "revision-papers", name: "Revision Papers", description: "Practice questions for focused learner revision.", icon: "revision" },
  { slug: "marking-schemes", name: "Marking Schemes", description: "Clear marking guides to go with assessments.", icon: "marking" },
  { slug: "notes", name: "Notes", description: "Concise learner and teacher notes by learning area.", icon: "notes" },
  { slug: "worksheets", name: "Worksheets", description: "Printable activities for classwork and homework.", icon: "worksheet" },
  { slug: "teaching-guides", name: "Teaching Guides", description: "Guidance and teaching aids for learning areas.", icon: "guide" },
  { slug: "learning-activities", name: "Learning Activities", description: "Hands-on activities that build competencies.", icon: "activity" },
  { slug: "other", name: "Other Resources", description: "Other CBC teaching and learning materials.", icon: "other" },
];

export const categoryBySlug = (slug: string) => categories.find((c) => c.slug === slug);

export const terms = [
  { slug: "term-1", name: "Term 1" },
  { slug: "term-2", name: "Term 2" },
  { slug: "term-3", name: "Term 3" },
  { slug: "all-terms", name: "All terms" },
] as const;

export type TermSlug = (typeof terms)[number]["slug"];
export const termName = (slug: string) => terms.find((t) => t.slug === slug)?.name ?? slug;

/** Learning areas ("subjects"), with the levels they apply to. */
export type SubjectDef = { slug: string; name: string; levels: LevelSlug[] };

const PP: LevelSlug = "pre-primary";
const LP: LevelSlug = "lower-primary";
const UP: LevelSlug = "upper-primary";
const JS: LevelSlug = "junior-school";
const SS: LevelSlug = "senior-school";

export const subjects: SubjectDef[] = [
  { slug: "language-activities", name: "Language Activities", levels: [PP] },
  { slug: "mathematical-activities", name: "Mathematical Activities", levels: [PP] },
  { slug: "psychomotor-creative-activities", name: "Psychomotor and Creative Activities", levels: [PP] },
  { slug: "environmental-activities", name: "Environmental Activities", levels: [PP, LP] },
  { slug: "english", name: "English", levels: [LP, UP, JS, SS] },
  { slug: "kiswahili", name: "Kiswahili", levels: [LP, UP, JS, SS] },
  { slug: "mathematics", name: "Mathematics", levels: [LP, UP, JS, SS] },
  { slug: "religious-education", name: "Religious Education", levels: [PP, LP, UP, JS, SS] },
  { slug: "creative-activities", name: "Creative Activities", levels: [LP] },
  { slug: "science-technology", name: "Science and Technology", levels: [UP] },
  { slug: "agriculture-nutrition", name: "Agriculture and Nutrition", levels: [UP] },
  { slug: "social-studies", name: "Social Studies", levels: [UP, JS] },
  { slug: "creative-arts", name: "Creative Arts", levels: [UP, JS] },
  { slug: "physical-health-education", name: "Physical and Health Education", levels: [UP] },
  { slug: "integrated-science", name: "Integrated Science", levels: [JS] },
  { slug: "health-education", name: "Health Education", levels: [JS] },
  { slug: "pre-technical-studies", name: "Pre-Technical Studies", levels: [JS] },
  { slug: "business-studies", name: "Business Studies", levels: [JS, SS] },
  { slug: "agriculture", name: "Agriculture", levels: [JS] },
  { slug: "life-skills", name: "Life Skills Education", levels: [JS] },
  { slug: "sports-physical-education", name: "Sports and Physical Education", levels: [JS, SS] },
  { slug: "physics", name: "Physics", levels: [SS] },
  { slug: "chemistry", name: "Chemistry", levels: [SS] },
  { slug: "biology", name: "Biology", levels: [SS] },
  { slug: "computer-science", name: "Computer Science", levels: [SS] },
  { slug: "geography", name: "Geography", levels: [SS] },
  { slug: "history-citizenship", name: "History and Citizenship", levels: [SS] },
  { slug: "literature-in-english", name: "Literature in English", levels: [SS] },
  { slug: "community-service-learning", name: "Community Service Learning", levels: [SS] },
];

export const subjectBySlug = (slug: string) => subjects.find((s) => s.slug === slug);
export const subjectsForLevel = (level: LevelSlug) => subjects.filter((s) => s.levels.includes(level));

export const sortOptions = [
  { value: "newest", label: "Newest" },
  { value: "popular", label: "Most popular" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
] as const;

export type SortValue = (typeof sortOptions)[number]["value"];
