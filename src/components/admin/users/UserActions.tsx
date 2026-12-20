"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ConfirmDialog } from "@/components/feedback/ConfirmDialog";
import { useToast } from "@/components/feedback/ToastProvider";
import { messages } from "@/lib/messages";
import { setUserActive, setUserRole } from "@/server/actions/admin-m15";

type PendingAction = "role" | "disable" | "enable";

export default function UserActions({
  userId,
  name,
  role,
  isActive,
  isSelf,
}: {
  userId: string;
  name: string;
  role: "user" | "admin";
  isActive: boolean;
  isSelf: boolean;
}) {
  const router = useRouter();
  const toast = useToast();
  const [action, setAction] = useState<PendingAction | null>(null);
  const [busy, setBusy] = useState(false);

  const handleConfirm = async () => {
    if (!action || busy) return;
    setBusy(true);
    const handle = toast.loading(messages.admin.userLoading());
    try {
      const result =
        action === "role"
          ? await setUserRole({
              userId,
              role: role === "admin" ? "user" : "admin",
            })
          : await setUserActive({
              userId,
              isActive: action === "enable",
            });
      if (!result.ok) {
        handle.update(result.error, { kind: "error" });
        return;
      }
      if (action === "role") {
        handle.update(
          messages.admin.userRoleChanged(
            result.data.name,
            result.data.role === "admin" ? "Admin" : "Client"
          ),
          { kind: "success" }
        );
      } else if (result.data.isActive) {
        handle.update(messages.admin.userEnabled(result.data.name), {
          kind: "success",
        });
      } else {
        handle.update(messages.admin.userDisabled(result.data.name), {
          kind: "success",
        });
      }
      setAction(null);
      router.refresh();
    } catch {
      handle.update(messages.common.genericFailure(), { kind: "error" });
    } finally {
      setBusy(false);
    }
  };

  const title =
    action === "role"
      ? role === "admin"
        ? `Change ${name} to Client?`
        : `Make ${name} an admin?`
      : action === "disable"
        ? `Disable ${name}'s account?`
        : `Enable ${name}'s account?`;
  const description =
    action === "role"
      ? role === "admin"
        ? "They will lose access to the admin dashboard and return to a Client role."
        : "Admins can manage trips, bookings, payments, users, enquiries and site content."
      : action === "disable"
        ? "They will be signed out and cannot sign in or use the site until re-enabled."
        : "They will be able to sign in and use the site again.";
  const confirmLabel =
    action === "role"
      ? role === "admin"
        ? "Change to Client"
        : "Make admin"
      : action === "disable"
        ? "Disable account"
        : "Enable account";

  return (
    <div className="flex flex-wrap gap-2">
      <button
        type="button"
        disabled={isSelf || busy}
        title={isSelf ? "You can't change your own role" : undefined}
        onClick={() => setAction("role")}
        className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {role === "admin" ? "Change to Client" : "Make admin"}
      </button>
      <button
        type="button"
        disabled={isSelf || busy}
        title={isSelf ? "You can't disable your own account" : undefined}
        onClick={() => setAction(isActive ? "disable" : "enable")}
        className={`rounded-xl border px-3.5 py-2 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
          isActive
            ? "border-red-200 bg-white text-red-600 hover:bg-red-50"
            : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
        }`}
      >
        {isActive ? "Disable account" : "Enable account"}
      </button>

      <ConfirmDialog
        open={action !== null}
        title={title}
        description={description}
        confirmLabel={busy ? messages.admin.userLoading() : confirmLabel}
        cancelLabel="Cancel"
        tone={action === "disable" ? "danger" : "default"}
        confirmDisabled={busy}
        cancelDisabled={busy}
        onConfirm={() => void handleConfirm()}
        onCancel={() => {
          if (!busy) setAction(null);
        }}
      />
    </div>
  );
}
