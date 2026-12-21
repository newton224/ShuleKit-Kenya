"use client";

import { useActionState, useState } from "react";
import { Loader2, Star } from "lucide-react";
import { useOwnsResource } from "@/components/use-owns-resource";
import { initialActionState } from "@/lib/action-state";
import { submitReview } from "@/lib/review-actions";

/** Shown only to people who bought the resource. */
export function ReviewForm({ resourceId }: { resourceId: string }) {
  const owned = useOwnsResource(resourceId);
  const [state, action, pending] = useActionState(submitReview, initialActionState);
  const [rating, setRating] = useState(0);
  if (!owned) return null;

  return (
    <form action={action} className="card mt-6 space-y-4 p-4 sm:p-5">
      <h3 className="text-lg">Review this resource</h3>
      <p className="-mt-2 text-sm text-muted">Only customers who bought it can review. Saving again updates your review.</p>
      <input type="hidden" name="resourceId" value={resourceId} />
      <fieldset>
        <legend className="mb-1.5 text-sm font-semibold">Your rating</legend>
        <div className="flex gap-1">
          {[1, 2, 3, 4, 5].map((n) => (
            <label key={n} className="cursor-pointer rounded-md p-1 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ring">
              <input type="radio" name="rating" value={n} className="sr-only" required checked={rating === n} onChange={() => setRating(n)} aria-label={`${n} star${n === 1 ? "" : "s"}`} />
              <Star className={`size-7 ${n <= rating ? "fill-accent text-accent" : "text-border"}`} aria-hidden="true" />
            </label>
          ))}
        </div>
      </fieldset>
      <div>
        <label htmlFor="review-comment" className="mb-1.5 block text-sm font-semibold">
          Comment <span className="font-normal text-muted">(optional)</span>
        </label>
        <textarea id="review-comment" name="comment" rows={3} maxLength={1000} className="input" />
      </div>
      {state.error && <p className="text-sm text-danger" role="alert">{state.error}</p>}
      {state.ok && <p className="text-sm text-success" role="status">{state.message}</p>}
      <button type="submit" disabled={pending || rating === 0} className="btn btn-primary">
        {pending && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
        Save review
      </button>
    </form>
  );
}
