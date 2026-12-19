"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Container from "@/components/layout/Container";
import SectionTitle from "@/components/ui/SectionTitle";
import Spinner from "@/components/ui/Spinner";
import FormError from "@/components/feedback/FormError";
import { useToast } from "@/components/feedback/ToastProvider";
import { helpTopics } from "@/data/site";
import { getIcon } from "@/lib/icons";
import { messages } from "@/lib/messages";
import { createEnquiry } from "@/server/actions/enquiries";

const Check = getIcon("Check");
const Send = getIcon("Send");

const inputClass = (invalid: boolean) =>
  `w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-ink outline-none transition-colors placeholder:text-body/70 focus:ring-2 focus:ring-contact-green/30 ${
    invalid ? "border-red-300" : "border-contact-line"
  }`;

export default function ContactForm() {
  const toast = useToast();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [topic, setTopic] = useState("");
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successRef, setSuccessRef] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const honeypotRef = useRef<HTMLInputElement>(null);
  const startedAtRef = useRef(0);
  const runningRef = useRef(false);

  useEffect(() => {
    startedAtRef.current = Date.now();
  }, []);

  function resetForm() {
    setName("");
    setEmail("");
    setPhone("");
    setTopic("");
    setMessage("");
    setErrors({});
    setErrorMessage(null);
    startedAtRef.current = Date.now();
    if (honeypotRef.current) honeypotRef.current.value = "";
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || runningRef.current) return;

    runningRef.current = true;
    setPending(true);
    setErrorMessage(null);
    const handle = toast.loading(messages.enquiry.loading());

    try {
      const result = await createEnquiry({
        source: "CONTACT",
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        topic,
        message: message.trim(),
        website: honeypotRef.current?.value ?? "",
        startedAt: startedAtRef.current,
      });

      if (!result.ok) {
        handle.update(result.error, { kind: "error" });
        setErrors(result.fieldErrors ?? {});
        setErrorMessage(result.error);
        return;
      }

      handle.update(messages.enquiry.success(), { kind: "success" });
      setSuccessRef(result.data.ref);
      resetForm();
    } catch {
      const failure = messages.enquiry.failure();
      handle.update(failure, { kind: "error" });
      setErrorMessage(failure);
    } finally {
      runningRef.current = false;
      setPending(false);
    }
  }

  return (
    <section id="send-us-a-message" className="bg-white pb-16 pt-4">
      <Container>
        <SectionTitle
          align="center"
          title="Send us a message"
          description="Fill in the form and our travel experts will reply within one working day."
        />

        <div className="mx-auto mt-8 max-w-3xl rounded-2xl border border-contact-line bg-white p-5 shadow-sm sm:p-7">
          {successRef && (
            <div
              role="status"
              className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-contact-line bg-contact-tint px-4 py-3"
            >
              <div className="flex items-start gap-2.5">
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-contact-green text-white">
                  <Check size={14} />
                </span>
                <div>
                  <p className="text-sm font-semibold text-ink">
                    Message sent &mdash; Ref {successRef}
                  </p>
                  <p className="mt-0.5 text-xs text-body">
                    Quote this reference if you contact us about it.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSuccessRef(null)}
                className="text-xs font-semibold text-contact-green hover:underline"
              >
                Send another message
              </button>
            </div>
          )}

          <form
            onSubmit={handleSubmit}
            noValidate
            aria-busy={pending}
            className="relative flex flex-col gap-4"
          >
            <input
              ref={honeypotRef}
              type="text"
              name="website"
              tabIndex={-1}
              autoComplete="off"
              aria-hidden="true"
              className="pointer-events-none absolute -left-[9999px] h-0 w-0 opacity-0"
            />

            <FormError message={errorMessage} />

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="contactFormName"
                  className="block text-sm font-semibold text-ink"
                >
                  Name
                </label>
                <input
                  id="contactFormName"
                  name="name"
                  type="text"
                  autoComplete="name"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  aria-invalid={errors.name ? true : undefined}
                  className={`mt-1.5 ${inputClass(Boolean(errors.name))}`}
                />
                {errors.name && (
                  <p className="mt-1 text-xs text-red-600">{errors.name}</p>
                )}
              </div>
              <div>
                <label
                  htmlFor="contactFormEmail"
                  className="block text-sm font-semibold text-ink"
                >
                  Email
                </label>
                <input
                  id="contactFormEmail"
                  name="email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  aria-invalid={errors.email ? true : undefined}
                  className={`mt-1.5 ${inputClass(Boolean(errors.email))}`}
                />
                {errors.email && (
                  <p className="mt-1 text-xs text-red-600">{errors.email}</p>
                )}
              </div>
              <div>
                <label
                  htmlFor="contactFormPhone"
                  className="block text-sm font-semibold text-ink"
                >
                  Phone <span className="font-normal text-body">(optional)</span>
                </label>
                <input
                  id="contactFormPhone"
                  name="phone"
                  type="tel"
                  autoComplete="tel"
                  placeholder="+91 98765 43210 or +81 90 1234 5678"
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                  aria-invalid={errors.phone ? true : undefined}
                  className={`mt-1.5 ${inputClass(Boolean(errors.phone))}`}
                />
                {errors.phone && (
                  <p className="mt-1 text-xs text-red-600">{errors.phone}</p>
                )}
              </div>
              <div>
                <label
                  htmlFor="contactFormTopic"
                  className="block text-sm font-semibold text-ink"
                >
                  Topic
                </label>
                <select
                  id="contactFormTopic"
                  name="topic"
                  value={topic}
                  onChange={(event) => setTopic(event.target.value)}
                  aria-invalid={errors.topic ? true : undefined}
                  className={`mt-1.5 ${inputClass(Boolean(errors.topic))}`}
                >
                  <option value="">Select a topic</option>
                  {helpTopics.map((item) => (
                    <option key={item.id} value={item.title}>
                      {item.title}
                    </option>
                  ))}
                </select>
                {errors.topic && (
                  <p className="mt-1 text-xs text-red-600">{errors.topic}</p>
                )}
              </div>
            </div>

            <div>
              <label
                htmlFor="contactFormMessage"
                className="block text-sm font-semibold text-ink"
              >
                Message
              </label>
              <textarea
                id="contactFormMessage"
                name="message"
                rows={5}
                maxLength={2000}
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                aria-invalid={errors.message ? true : undefined}
                aria-describedby="contactFormMessage-hint"
                className={`mt-1.5 ${inputClass(Boolean(errors.message))}`}
              />
              <div className="mt-1 flex items-center justify-between gap-2">
                {errors.message ? (
                  <p className="text-xs text-red-600">{errors.message}</p>
                ) : (
                  <p id="contactFormMessage-hint" className="text-xs text-body">
                    10–2000 characters.
                  </p>
                )}
                <span className="shrink-0 text-xs text-body">
                  {message.length}/2000
                </span>
              </div>
            </div>

            <div>
              <button
                type="submit"
                disabled={pending}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-contact-green px-7 py-3 text-sm font-semibold text-white transition-opacity hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {pending ? (
                  <>
                    <Spinner size={16} />
                    {messages.enquiry.loading()}
                  </>
                ) : (
                  <>
                    Send message
                    <Send size={15} />
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </Container>
    </section>
  );
}
