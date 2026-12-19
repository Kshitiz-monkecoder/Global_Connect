"use client";

import { useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import FormError from "@/components/feedback/FormError";
import { useToast } from "@/components/feedback/ToastProvider";
import Spinner from "@/components/ui/Spinner";
import { reviewSchema } from "@/lib/account/schemas";
import { parseInput } from "@/lib/action";
import { getIcon } from "@/lib/icons";
import { messages } from "@/lib/messages";
import { submitReview } from "@/server/actions/account";

const Star = getIcon("Star");

export default function ReviewForm({ bookingRef }: { bookingRef: string }) {
  const router = useRouter();
  const toast = useToast();
  const [rating, setRating] = useState(0);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const submittingRef = useRef(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || submittingRef.current) return;

    setErrorMessage(null);
    const parsed = parseInput(reviewSchema, {
      ref: bookingRef,
      rating,
      title,
      body,
    });
    if (!parsed.success) {
      setErrors(parsed.fieldErrors);
      setErrorMessage(parsed.error);
      toast.error(parsed.error);
      return;
    }

    submittingRef.current = true;
    setPending(true);
    setErrors({});
    const handle = toast.loading(messages.review.loading());

    try {
      const result = await submitReview({
        ref: bookingRef,
        rating,
        title,
        body,
      });
      if (!result.ok) {
        handle.update(result.error, { kind: "error" });
        setErrors(result.fieldErrors ?? {});
        setErrorMessage(result.error);
        return;
      }
      handle.update(messages.review.success(), { kind: "success" });
      router.refresh();
    } catch {
      const failure = messages.review.failure();
      handle.update(failure, { kind: "error" });
      setErrorMessage(failure);
    } finally {
      submittingRef.current = false;
      setPending(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      aria-busy={pending}
      className="flex flex-col gap-4"
    >
      <FormError message={errorMessage} />

      <fieldset>
        <legend className="text-sm font-semibold text-ink">
          Your rating
        </legend>
        <div
          role="radiogroup"
          aria-label="Your rating"
          className="mt-2 flex items-center gap-1.5"
        >
          {[1, 2, 3, 4, 5].map((value) => (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={rating === value}
              aria-label={`${value} star${value === 1 ? "" : "s"}`}
              disabled={pending}
              onClick={() => setRating(value)}
              className="flex h-9 w-9 items-center justify-center rounded-full transition-colors hover:bg-cream disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Star
                size={22}
                className={
                  value <= rating
                    ? "fill-brand-gold text-brand-gold"
                    : "text-line"
                }
              />
            </button>
          ))}
        </div>
        {errors.rating && (
          <p className="mt-1 text-xs text-red-600">{errors.rating}</p>
        )}
      </fieldset>

      <div>
        <label
          htmlFor="reviewTitle"
          className="block text-sm font-semibold text-ink"
        >
          Title <span className="font-normal text-body">(optional)</span>
        </label>
        <input
          id="reviewTitle"
          type="text"
          maxLength={120}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          aria-invalid={errors.title ? true : undefined}
          className={`mt-1.5 w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-ink outline-none transition-colors focus:ring-2 focus:ring-tours-purple/40 ${
            errors.title ? "border-red-300" : "border-line"
          }`}
        />
        {errors.title && (
          <p className="mt-1 text-xs text-red-600">{errors.title}</p>
        )}
      </div>

      <div>
        <label
          htmlFor="reviewBody"
          className="block text-sm font-semibold text-ink"
        >
          Your review
        </label>
        <textarea
          id="reviewBody"
          rows={4}
          maxLength={1000}
          value={body}
          onChange={(event) => setBody(event.target.value)}
          aria-invalid={errors.body ? true : undefined}
          aria-describedby="reviewBody-hint"
          className={`mt-1.5 w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-ink outline-none transition-colors focus:ring-2 focus:ring-tours-purple/40 ${
            errors.body ? "border-red-300" : "border-line"
          }`}
        />
        <div className="mt-1 flex items-center justify-between gap-2">
          {errors.body ? (
            <p className="text-xs text-red-600">{errors.body}</p>
          ) : (
            <p id="reviewBody-hint" className="text-xs text-body">
              Share your experience (20–1000 characters).
            </p>
          )}
          <span className="shrink-0 text-xs text-body">
            {body.length}/1000
          </span>
        </div>
      </div>

      <div className="pt-1">
        <button
          type="submit"
          disabled={pending}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-tours-purple to-[#b23fc0] px-5 py-3 text-sm font-semibold text-white shadow-sm transition-opacity hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {pending ? (
            <>
              <Spinner size={16} />
              {messages.review.loading()}
            </>
          ) : (
            "Submit review"
          )}
        </button>
      </div>
    </form>
  );
}
