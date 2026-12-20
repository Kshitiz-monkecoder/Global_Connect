"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Field from "@/components/admin/kit/Field";
import Select from "@/components/admin/kit/Select";
import Textarea from "@/components/admin/kit/Textarea";
import { useToast } from "@/components/feedback/ToastProvider";
import { messages } from "@/lib/messages";
import { updateEnquiry } from "@/server/actions/admin-m15";
import type { AdminEnquiryDetail } from "@/types/admin-m15";

export default function EnquiryControls({
  enquiry,
}: {
  enquiry: AdminEnquiryDetail;
}) {
  const router = useRouter();
  const toast = useToast();
  const [status, setStatus] = useState(enquiry.status);
  const [notes, setNotes] = useState(enquiry.adminNotes ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSave = async () => {
    if (busy) return;
    setBusy(true);
    setError(null);
    const handle = toast.loading(messages.admin.enquiryLoading());
    try {
      const result = await updateEnquiry({
        id: enquiry.id,
        status,
        adminNotes: notes,
      });
      if (!result.ok) {
        handle.update(result.error, { kind: "error" });
        setError(result.error);
        return;
      }
      handle.update(messages.admin.enquiryUpdated(), { kind: "success" });
      router.refresh();
    } catch {
      handle.update(messages.common.genericFailure(), { kind: "error" });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <Field label="Status">
        <Select
          value={status}
          onChange={(event) =>
            setStatus(
              event.target.value as AdminEnquiryDetail["status"]
            )
          }
        >
          <option value="NEW">New</option>
          <option value="IN_PROGRESS">In progress</option>
          <option value="RESOLVED">Resolved</option>
        </Select>
      </Field>
      <Field label="Internal notes" hint="Only admins can see these notes.">
        <Textarea
          rows={4}
          value={notes}
          maxLength={4000}
          onChange={(event) => setNotes(event.target.value)}
          placeholder="Add internal notes…"
        />
      </Field>
      {error && (
        <p role="alert" className="text-xs font-medium text-red-600">
          {error}
        </p>
      )}
      <div>
        <button
          type="button"
          disabled={busy}
          onClick={() => void handleSave()}
          className="rounded-xl bg-brand-dark px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-dark-2 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {busy ? messages.admin.enquiryLoading() : "Save enquiry"}
        </button>
      </div>
    </div>
  );
}
