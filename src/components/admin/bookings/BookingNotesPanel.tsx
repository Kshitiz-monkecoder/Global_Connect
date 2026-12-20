"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Field from "@/components/admin/kit/Field";
import Textarea from "@/components/admin/kit/Textarea";
import { useToast } from "@/components/feedback/ToastProvider";
import { formatDateTime } from "@/lib/format";
import { messages } from "@/lib/messages";
import { addBookingNote } from "@/server/actions/admin-bookings";
import type { AdminBookingNoteView } from "@/types/admin-bookings";

export default function BookingNotesPanel({
  bookingId,
  notes,
}: {
  bookingId: string;
  notes: AdminBookingNoteView[];
}) {
  const router = useRouter();
  const toast = useToast();
  const [body, setBody] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleAdd = async () => {
    if (busy) return;
    const trimmed = body.trim();
    if (trimmed.length < 2) {
      setError(messages.admin.noteRequired());
      return;
    }
    setBusy(true);
    setError(null);
    const handle = toast.loading(messages.admin.noteLoading());
    try {
      const result = await addBookingNote({ bookingId, body: trimmed });
      if (!result.ok) {
        handle.update(result.error, { kind: "error" });
        setError(result.fieldErrors?.body ?? result.error);
        return;
      }
      handle.update(messages.admin.noteSaved(), { kind: "success" });
      setBody("");
      router.refresh();
    } catch {
      handle.update(messages.common.genericFailure(), { kind: "error" });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50/60 p-4">
        <Field
          label="Add an internal note"
          hint="Only admins can see these notes — they are never shown to the client."
          error={error}
        >
          <Textarea
            rows={3}
            value={body}
            maxLength={2000}
            onChange={(event) => {
              setBody(event.target.value);
              if (error) setError(null);
            }}
            placeholder="e.g. Called client to confirm passport details"
          />
        </Field>
        <div className="flex justify-end">
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleAdd()}
            className="rounded-xl bg-brand-dark px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-dark-2 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {busy ? messages.admin.noteLoading() : "Add note"}
          </button>
        </div>
      </div>

      {notes.length === 0 ? (
        <p className="text-sm text-slate-500">No internal notes yet.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {notes.map((note) => (
            <li
              key={note.id}
              className="rounded-xl border border-slate-200 bg-white p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                <span className="font-semibold text-slate-700">
                  {note.author.fullName ?? note.author.email ?? "Admin"}
                  <span className="ml-2 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-slate-500">
                    {note.author.role === "admin" ? "Admin" : "Client"}
                  </span>
                </span>
                <time>{formatDateTime(note.createdAt)}</time>
              </div>
              <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
                {note.body}
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
