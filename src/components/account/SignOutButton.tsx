"use client";

import ActionButton from "@/components/feedback/ActionButton";
import { useSignOut } from "@/lib/hooks/useSignOut";
import { messages } from "@/lib/messages";
import { getIcon } from "@/lib/icons";

const LogOut = getIcon("LogOut");

export default function SignOutButton() {
  const { signOut, pending } = useSignOut({ redirectTo: "/" });

  return (
    <ActionButton
      type="button"
      variant="outline-dark"
      shape="rounded"
      pending={pending}
      pendingLabel={messages.auth.logoutLoading()}
      icon={<LogOut size={15} />}
      iconPosition="left"
      onClick={() => {
        void signOut();
      }}
    >
      Sign out of this device
    </ActionButton>
  );
}
