"use client";

import { useEffect, useRef, type MouseEvent } from "react";
import Button, { type ButtonAsButton } from "@/components/ui/Button";
import Spinner from "@/components/ui/Spinner";

export interface ActionButtonProps extends ButtonAsButton {
  pending?: boolean;
  pendingLabel?: string;
  spinnerSize?: number;
}

export default function ActionButton({
  pending = false,
  pendingLabel = "Saving\u2026",
  spinnerSize = 16,
  disabled,
  icon,
  children,
  onClick,
  ...rest
}: ActionButtonProps) {
  const lockRef = useRef(false);
  const pendingRef = useRef(pending);

  useEffect(() => {
    pendingRef.current = pending;
    if (!pending) lockRef.current = false;
  }, [pending]);

  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    if (pendingRef.current || lockRef.current) {
      event.preventDefault();
      event.stopPropagation();
      return;
    }

    lockRef.current = true;
    onClick?.(event);

    window.setTimeout(() => {
      if (!pendingRef.current) lockRef.current = false;
    }, 0);
  };

  return (
    <Button
      {...rest}
      disabled={disabled || pending}
      aria-busy={pending || undefined}
      onClick={handleClick}
      icon={pending ? <Spinner size={spinnerSize} /> : icon}
    >
      {pending ? pendingLabel : children}
    </Button>
  );
}
