"use client";

import { useState } from "react";
import type { TourDetail } from "@/types/travel";
import { getIcon } from "@/lib/icons";

const Plus = getIcon("Plus");
const Minus = getIcon("Minus");

export default function TourFaq({ detail }: { detail: TourDetail }) {
  const [openId, setOpenId] = useState<string | null>(null);

  if (detail.faqs.length === 0) return null;

  return (
    <section>
      <h2 className="font-display text-xl font-bold text-ink sm:text-2xl">
        Frequently Asked Questions
      </h2>

      <ul className="mt-5 flex flex-col gap-3">
        {detail.faqs.map((faq) => {
          const open = openId === faq.id;
          return (
            <li
              key={faq.id}
              className="overflow-hidden rounded-2xl border border-line bg-white shadow-sm"
            >
              <button
                type="button"
                aria-expanded={open}
                aria-controls={`${faq.id}-panel`}
                onClick={() => setOpenId(open ? null : faq.id)}
                className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
              >
                <span className="text-sm font-semibold text-ink">
                  {faq.question}
                </span>
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-tours-purple-soft text-tours-purple">
                  {open ? <Minus size={13} /> : <Plus size={13} />}
                </span>
              </button>
              {open && (
                <p
                  id={`${faq.id}-panel`}
                  className="border-t border-line px-5 py-4 text-sm leading-relaxed text-body"
                >
                  {faq.answer}
                </p>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
