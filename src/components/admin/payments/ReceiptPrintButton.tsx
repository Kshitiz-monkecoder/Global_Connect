"use client";

export default function ReceiptPrintButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="rounded-xl bg-brand-dark px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-dark-2"
    >
      Print receipt
    </button>
  );
}
