"use client";

import { useState } from "react";
import Container from "@/components/layout/Container";
import SectionTitle from "@/components/ui/SectionTitle";
import Button from "@/components/ui/Button";
import type { Faq } from "@/types/travel";
import { getIcon } from "@/lib/icons";

const Plus = getIcon("Plus");
const Minus = getIcon("Minus");
const Headphones = getIcon("Headphones");

export default function FaqSection({ faqs }: { faqs: Faq[] }) {
  const [openId, setOpenId] = useState<string | null>(faqs[0]?.id ?? null);

  if (faqs.length === 0) return null;

  return (
    <section className="bg-cream py-16">
      <Container>
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:gap-14">
          <div className="lg:sticky lg:top-6 lg:self-start">
            <SectionTitle
              eyebrow="Need To Know"
              title="Frequently Asked Questions"
              description="The things travellers ask us most before booking — payments, inclusions, changes and support on the road."
            />
            <Button
              href="/contact"
              variant="outline-dark"
              shape="rounded"
              size="md"
              icon={<Headphones size={16} />}
              className="mt-6"
            >
              Talk to a Travel Expert
            </Button>
          </div>

          <ul className="flex flex-col gap-3">
            {faqs.map((faq) => {
              const open = openId === faq.id;
              return (
                <li
                  key={faq.id}
                  className="overflow-hidden rounded-2xl border border-line bg-white shadow-sm"
                >
                  <h3>
                    <button
                      type="button"
                      aria-expanded={open}
                      aria-controls={`${faq.id}-panel`}
                      onClick={() => setOpenId(open ? null : faq.id)}
                      className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-cream/70"
                    >
                      <span className="text-sm font-semibold text-ink sm:text-base">
                        {faq.question}
                      </span>
                      <span
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full transition-colors ${
                          open
                            ? "bg-brand-dark text-white"
                            : "bg-brand-gold/15 text-brand-gold-dark"
                        }`}
                      >
                        {open ? <Minus size={14} /> : <Plus size={14} />}
                      </span>
                    </button>
                  </h3>

                  <div
                    id={`${faq.id}-panel`}
                    aria-hidden={!open}
                    className={`grid transition-all duration-300 ease-out ${
                      open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
                    }`}
                  >
                    <div className="overflow-hidden">
                      <p className="border-t border-line px-5 py-4 text-sm leading-relaxed text-body">
                        {faq.answer}
                      </p>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </Container>
    </section>
  );
}
