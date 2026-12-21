"use client";

import { useActionState } from "react";
import { Loader2 } from "lucide-react";
import { saveResource } from "@/lib/admin/resource-actions";
import { initialActionState } from "@/lib/action-state";

export type Option = { id: string; name: string; group?: string };
export type ResourceFormValues = {
  id?: string; title?: string; slug?: string; description?: string; categoryId?: string; gradeId?: string; subjectId?: string;
  term?: string; year?: string; price?: string; compareAtPrice?: string; includes?: string; curriculumAlignment?: string;
};

function Err({ id, errors }: { id: string; errors?: string[] }) {
  return errors?.length ? <p id={id} className="mt-1 text-sm text-danger">{errors[0]}</p> : null;
}

export function ResourceForm({ values, categories, grades, subjects }: { values: ResourceFormValues; categories: Option[]; grades: Option[]; subjects: Option[] }) {
  const [state, action, pending] = useActionState(saveResource, initialActionState);
  const v = { ...values, ...state.values } as ResourceFormValues & Record<string, string>;
  const fe = state.fieldErrors ?? {};
  const field = (name: string) => ({ "aria-invalid": fe[name] ? true : undefined, "aria-describedby": fe[name] ? `${name}-err` : undefined });
  const label = "mb-1.5 block text-sm font-semibold";

  return (
    <form action={action} className="card space-y-5 p-4 sm:p-6" noValidate>
      {values.id && <input type="hidden" name="id" value={values.id} />}

      <div>
        <label htmlFor="title" className={label}>Title</label>
        <input id="title" name="title" defaultValue={v.title} required maxLength={200} className="input" {...field("title")} />
        <Err id="title-err" errors={fe.title} />
      </div>
      <div>
        <label htmlFor="slug" className={label}>Web address (slug) <span className="font-normal text-muted">(optional, made from the title)</span></label>
        <input id="slug" name="slug" defaultValue={v.slug} maxLength={120} className="input" {...field("slug")} />
        <Err id="slug-err" errors={fe.slug} />
      </div>
      <div>
        <label htmlFor="description" className={label}>Description</label>
        <textarea id="description" name="description" defaultValue={v.description} required rows={6} maxLength={5000} className="input" {...field("description")} />
        <Err id="description-err" errors={fe.description} />
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="categoryId" className={label}>Resource type</label>
          <select id="categoryId" name="categoryId" defaultValue={v.categoryId ?? ""} required className="input" {...field("categoryId")}>
            <option value="" disabled>Choose…</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <Err id="categoryId-err" errors={fe.categoryId} />
        </div>
        <div>
          <label htmlFor="gradeId" className={label}>Grade</label>
          <select id="gradeId" name="gradeId" defaultValue={v.gradeId ?? ""} required className="input" {...field("gradeId")}>
            <option value="" disabled>Choose…</option>
            {grades.map((g) => <option key={g.id} value={g.id}>{g.group ? `${g.group} – ` : ""}{g.name}</option>)}
          </select>
          <Err id="gradeId-err" errors={fe.gradeId} />
        </div>
        <div>
          <label htmlFor="subjectId" className={label}>Subject <span className="font-normal text-muted">(optional)</span></label>
          <select id="subjectId" name="subjectId" defaultValue={v.subjectId ?? ""} className="input">
            <option value="">None / general</option>
            {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="term" className={label}>Term</label>
          <select id="term" name="term" defaultValue={v.term ?? "all-terms"} className="input">
            <option value="all-terms">All terms</option>
            <option value="term-1">Term 1</option>
            <option value="term-2">Term 2</option>
            <option value="term-3">Term 3</option>
          </select>
        </div>
        <div>
          <label htmlFor="price" className={label}>Price (KSh)</label>
          <input id="price" name="price" inputMode="numeric" defaultValue={v.price ?? "0"} className="input" {...field("price")} />
          <p className="mt-1 text-sm text-muted">Enter 0 for a free resource.</p>
          <Err id="price-err" errors={fe.price} />
        </div>
        <div>
          <label htmlFor="compareAtPrice" className={label}>“Was” price (KSh) <span className="font-normal text-muted">(optional)</span></label>
          <input id="compareAtPrice" name="compareAtPrice" inputMode="numeric" defaultValue={v.compareAtPrice} className="input" {...field("compareAtPrice")} />
          <Err id="compareAtPrice-err" errors={fe.compareAtPrice} />
        </div>
        <div>
          <label htmlFor="year" className={label}>Year <span className="font-normal text-muted">(optional)</span></label>
          <input id="year" name="year" inputMode="numeric" defaultValue={v.year} placeholder="2026" className="input" {...field("year")} />
          <Err id="year-err" errors={fe.year} />
        </div>
        <div>
          <label htmlFor="curriculumAlignment" className={label}>Curriculum alignment note <span className="font-normal text-muted">(optional)</span></label>
          <input id="curriculumAlignment" name="curriculumAlignment" defaultValue={v.curriculumAlignment} maxLength={200} className="input" {...field("curriculumAlignment")} />
          <p className="mt-1 text-sm text-muted">Describe alignment factually. Do not claim KICD approval unless you have it.</p>
        </div>
      </div>

      <div>
        <label htmlFor="includes" className={label}>What is included <span className="font-normal text-muted">(one item per line)</span></label>
        <textarea id="includes" name="includes" defaultValue={v.includes} rows={4} className="input" {...field("includes")} />
        <Err id="includes-err" errors={fe.includes} />
      </div>

      {state.error && <p className="rounded-lg border border-danger/40 bg-danger/10 p-3 text-sm" role="alert">{state.error}</p>}
      {state.ok && <p className="rounded-lg border border-success/40 bg-success/10 p-3 text-sm" role="status">{state.message}</p>}

      <button type="submit" disabled={pending} className="btn btn-primary">
        {pending && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
        {values.id ? "Save changes" : "Create resource"}
      </button>
    </form>
  );
}
