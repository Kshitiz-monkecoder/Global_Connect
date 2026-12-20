"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { FormShell, Toggle } from "@/components/admin/kit";
import { useToast } from "@/components/feedback/ToastProvider";
import {
  EMAIL_TEMPLATE_DESCRIPTIONS,
  EMAIL_TEMPLATE_IDS,
  EMAIL_TEMPLATE_LABELS,
  type EmailTemplateId,
} from "@/lib/email/templates";
import { formatDateTime } from "@/lib/format";
import { messages } from "@/lib/messages";
import type { EmailTemplatesSetting } from "@/lib/site-settings";
import { updateEmailTemplates } from "@/server/actions/site-content";
import { resendOutboxEmail } from "@/server/actions/email";
import type { EmailOutboxRow } from "@/types/email";

export function EmailTemplatesForm({
  templates,
}: {
  templates: EmailTemplatesSetting;
}) {
  const router = useRouter();
  const toast = useToast();
  const [value, setValue] = useState<EmailTemplatesSetting>(templates);
  const dirty = JSON.stringify(value) !== JSON.stringify(templates);

  const update = (id: EmailTemplateId, checked: boolean) => {
    setValue((current) => ({ ...current, [id]: checked }));
  };

  return (
    <FormShell
      hasChanges={dirty}
      onDiscard={() => setValue(templates)}
      onSubmit={async () => {
        const result = await updateEmailTemplates(value);
        if (!result.ok) throw new Error(result.error);
        toast.success(messages.email.templatesSaved());
        router.refresh();
      }}
    >
      <section className="rounded-2xl border border-slate-200 bg-white p-5">
        <h2 className="font-sans text-base font-bold text-slate-900">
          Email notifications
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          Toggle each notification template. Emails are sent via Resend from the
          server after the request completes and are logged in the outbox.
        </p>
        <ul className="mt-5 flex flex-col divide-y divide-slate-100">
          {EMAIL_TEMPLATE_IDS.map((id) => (
            <li key={id} className="py-3.5 first:pt-0 last:pb-0">
              <Toggle
                checked={value[id]}
                onChange={(checked) => update(id, checked)}
                label={EMAIL_TEMPLATE_LABELS[id]}
                description={EMAIL_TEMPLATE_DESCRIPTIONS[id]}
              />
            </li>
          ))}
        </ul>
      </section>
    </FormShell>
  );
}

const STATUS_STYLES: Record<string, string> = {
  SENT: "bg-emerald-100 text-emerald-700",
  FAILED: "bg-red-100 text-red-700",
  PENDING: "bg-amber-100 text-amber-800",
};

export function EmailOutboxManager({
  rows,
  providerConfigured,
}: {
  rows: EmailOutboxRow[];
  providerConfigured: boolean;
}) {
  const router = useRouter();
  const toast = useToast();
  const [busyId, setBusyId] = useState<string | null>(null);

  const resend = async (id: string) => {
    setBusyId(id);
    try {
      const result = await resendOutboxEmail(id);
      if (!result.ok) throw new Error(result.error);
      toast.info(messages.email.resendQueued());
      router.refresh();
      window.setTimeout(() => router.refresh(), 1500);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : messages.email.resendFailed()
      );
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <section className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-sans text-base font-bold text-slate-900">
              Email outbox
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Recent notifications, newest first. Failed rows can be retried.
            </p>
          </div>
          <span
            className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
              providerConfigured
                ? "bg-emerald-50 text-emerald-700"
                : "bg-amber-50 text-amber-800"
            }`}
          >
            {providerConfigured
              ? "Resend configured"
              : "Resend not configured"}
          </span>
        </div>
        {!providerConfigured && (
          <p className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-3 text-xs text-amber-800">
            Set <code>RESEND_API_KEY</code> and <code>EMAIL_FROM</code> in the
            server environment. Sends attempted before configuration will show
            as failed here and can be resent.
          </p>
        )}
      </section>

      {rows.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-slate-300 bg-white px-4 py-10 text-center text-sm text-slate-500">
          No emails have been queued yet.
        </p>
      ) : (
        <div className="flex flex-col gap-2">
          {rows.map((row) => (
            <div
              key={row.id}
              className="flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4"
            >
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-slate-900">
                  <span className="break-all">{row.to}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                      STATUS_STYLES[row.status] ?? "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {row.status}
                  </span>
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {EMAIL_TEMPLATE_LABELS[row.template as EmailTemplateId] ??
                    row.template}{" "}
                  · attempts {row.attempts} · {formatDateTime(row.createdAt)}
                </p>
                {row.lastError && (
                  <p className="mt-1 break-words text-xs text-red-600">
                    {row.lastError}
                  </p>
                )}
              </div>
              {row.status === "FAILED" && (
                <button
                  type="button"
                  disabled={busyId === row.id}
                  onClick={() => void resend(row.id)}
                  className="rounded-xl bg-brand-dark px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-brand-dark-2 disabled:opacity-50"
                >
                  {busyId === row.id
                    ? messages.email.resendBusy()
                    : "Resend"}
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
