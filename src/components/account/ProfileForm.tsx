"use client";

import { useState, type FormEvent } from "react";
import FormError from "@/components/feedback/FormError";
import ActionButton from "@/components/feedback/ActionButton";
import { useServerAction } from "@/lib/hooks/useServerAction";
import { messages } from "@/lib/messages";
import { updateProfile } from "@/server/actions/account";

export default function ProfileForm({
  email,
  initialName,
  initialPhone,
  initialCurrency,
}: {
  email: string;
  initialName: string;
  initialPhone: string;
  initialCurrency: "INR" | "JPY";
}) {
  const [fullName, setFullName] = useState(initialName);
  const [phone, setPhone] = useState(initialPhone);
  const [preferredCurrency, setPreferredCurrency] = useState<"INR" | "JPY">(
    initialCurrency
  );

  const { run, pending, errors } = useServerAction(updateProfile, {
    loading: messages.account.profileLoading(),
    success: messages.account.profileSuccess(),
  });

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    run({ fullName, phone, preferredCurrency });
  }

  return (
    <form
      onSubmit={handleSubmit}
      aria-busy={pending}
      className="flex flex-col gap-4"
    >
      {errors.fullName && <FormError message={errors.fullName} />}
      {errors.phone && <FormError message={errors.phone} />}
      {errors.preferredCurrency && (
        <FormError message={errors.preferredCurrency} />
      )}

      <div>
        <label
          htmlFor="profileName"
          className="block text-sm font-semibold text-ink"
        >
          Full name
        </label>
        <input
          id="profileName"
          name="fullName"
          type="text"
          autoComplete="name"
          value={fullName}
          onChange={(event) => setFullName(event.target.value)}
          aria-invalid={errors.fullName ? true : undefined}
          className={`mt-1.5 w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-ink outline-none transition-colors focus:ring-2 focus:ring-tours-purple/40 ${
            errors.fullName ? "border-red-300" : "border-line"
          }`}
        />
      </div>

      <div>
        <label
          htmlFor="profileEmail"
          className="block text-sm font-semibold text-ink"
        >
          Email
        </label>
        <input
          id="profileEmail"
          type="email"
          value={email}
          readOnly
          aria-readonly="true"
          className="mt-1.5 w-full cursor-default rounded-xl border border-line bg-cream/60 px-3.5 py-2.5 text-sm text-body outline-none"
        />
        <p className="mt-1 text-xs text-body">
          Your email is managed by your login account.
        </p>
      </div>

      <div>
        <label
          htmlFor="profilePhone"
          className="block text-sm font-semibold text-ink"
        >
          Phone
        </label>
        <input
          id="profilePhone"
          name="phone"
          type="tel"
          autoComplete="tel"
          placeholder="+91 98765 43210 or +81 90 1234 5678"
          value={phone}
          onChange={(event) => setPhone(event.target.value)}
          aria-invalid={errors.phone ? true : undefined}
          className={`mt-1.5 w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-ink outline-none transition-colors focus:ring-2 focus:ring-tours-purple/40 ${
            errors.phone ? "border-red-300" : "border-line"
          }`}
        />
      </div>

      <fieldset>
        <legend className="text-sm font-semibold text-ink">
          Preferred currency
        </legend>
        <p className="mt-1 text-xs text-body">
          Used as your default display currency after you sign in.
        </p>
        <div className="mt-2 flex flex-wrap gap-2">
          {(["INR", "JPY"] as const).map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={preferredCurrency === option}
              disabled={pending}
              onClick={() => setPreferredCurrency(option)}
              className={`rounded-xl border px-4 py-2 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
                preferredCurrency === option
                  ? "border-tours-purple bg-tours-purple-soft text-tours-purple"
                  : "border-line bg-white text-ink hover:bg-cream"
              }`}
            >
              {option === "INR" ? "\u20b9 INR" : "\u00a5 JPY"}
            </button>
          ))}
        </div>
      </fieldset>

      <div className="pt-1">
        <ActionButton
          type="submit"
          pending={pending}
          pendingLabel={messages.account.profileLoading()}
          variant="dark"
          shape="rounded"
        >
          Save changes
        </ActionButton>
      </div>
    </form>
  );
}
