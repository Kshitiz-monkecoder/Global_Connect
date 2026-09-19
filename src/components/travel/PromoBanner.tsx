import { getIcon } from "@/lib/icons";

const Plane = getIcon("Plane");

export default function PromoBanner() {
  return (
    <div className="relative flex h-full min-h-[220px] flex-col justify-between overflow-hidden rounded-2xl bg-gradient-to-br from-[#0f2e52] via-[#153b66] to-[#0b2340] p-6 text-white shadow-lg">
      <Plane
        size={140}
        className="pointer-events-none absolute -right-6 -bottom-6 rotate-[-20deg] text-white/10"
      />
      <div className="relative z-10">
        <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.2em] text-brand-gold-light">
          Flights
        </span>
        <h3 className="mt-3 font-display text-2xl font-bold leading-snug">
          Japan &middot; Korea &middot; Europe
          <br />
          South East Asia
        </h3>
      </div>
      <div className="relative z-10 flex items-end justify-between">
        <p className="max-w-[70%] text-sm text-white/80">
          Fly with our trusted airline partners. Your next holiday starts here.
        </p>
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-gold text-brand-dark">
          <Plane size={18} />
        </span>
      </div>
    </div>
  );
}
