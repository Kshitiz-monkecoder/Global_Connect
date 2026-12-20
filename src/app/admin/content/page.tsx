import type { Metadata } from "next";
import Link from "next/link";
import {
  AnnouncementForm,
  ContactContentForm,
  CurrencyForm,
  FaqsManager,
  HomepageForm,
  LegalContentForm,
  OffersManager,
  PaymentInstructionsForm,
} from "@/components/admin/content/ContentForms";
import {
  EmailOutboxManager,
  EmailTemplatesForm,
} from "@/components/admin/content/EmailForms";
import { requireAdmin } from "@/lib/auth/guards";
import { getSiteSettings } from "@/server/queries/site-settings";
import {
  getAdminFaqs,
  getAdminOffers,
  getAdminTripOptions,
} from "@/server/queries/site-content";
import { listEmailOutboxRows } from "@/server/services/email-outbox";

export const metadata: Metadata = {
  title: "Site Content | Admin | MGR Global Connect",
  robots: { index: false, follow: false },
};

const tabs = [
  { id: "homepage", label: "Homepage" },
  { id: "offers", label: "Offers & deals" },
  { id: "faqs", label: "FAQs" },
  { id: "currency", label: "Currency & exchange rate" },
  { id: "contact", label: "Contact & company" },
  { id: "announcement", label: "Announcement banner" },
  { id: "payment", label: "Payment instructions" },
  { id: "legal", label: "Legal & info pages" },
  { id: "emails", label: "Email templates" },
  { id: "outbox", label: "Email outbox" },
] as const;

type TabId = (typeof tabs)[number]["id"];

function resolveTab(value: string | string[] | undefined): TabId {
  const raw = Array.isArray(value) ? value[0] : value;
  return tabs.some((tab) => tab.id === raw) ? (raw as TabId) : "homepage";
}

export default async function AdminContentPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdmin();
  const params = await searchParams;
  const tab = resolveTab(params.tab);
  const [settings, offers, faqs, trips, outbox] = await Promise.all([
    getSiteSettings(),
    getAdminOffers(),
    getAdminFaqs(),
    getAdminTripOptions(),
    tab === "outbox" ? listEmailOutboxRows(50) : Promise.resolve([]),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-sans text-2xl font-bold text-slate-900">
          Site content
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Edit public copy, images, offers, FAQs, contact details and legal pages
          without code. Changes go live on the public site right away.
        </p>
      </div>

      <nav
        aria-label="Content sections"
        className="flex flex-wrap gap-2 rounded-2xl border border-slate-200 bg-white p-2"
      >
        {tabs.map((item) => {
          const active = item.id === tab;
          return (
            <Link
              key={item.id}
              href={`/admin/content?tab=${item.id}`}
              aria-current={active ? "page" : undefined}
              className={`rounded-xl px-3.5 py-2 text-sm font-semibold transition-colors ${
                active
                  ? "bg-brand-dark text-white"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              }`}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>

      {tab === "homepage" && <HomepageForm settings={settings} />}
      {tab === "offers" && <OffersManager offers={offers} trips={trips} />}
      {tab === "faqs" && <FaqsManager faqs={faqs} />}
      {tab === "currency" && (
        <CurrencyForm fx={settings.fx} currency={settings.currency} />
      )}
      {tab === "contact" && (
        <ContactContentForm
          contact={settings.contact}
          social={settings.social}
        />
      )}
      {tab === "announcement" && <AnnouncementForm settings={settings} />}
      {tab === "payment" && (
        <PaymentInstructionsForm settings={settings.paymentInstructions} />
      )}
      {tab === "legal" && (
        <LegalContentForm legal={settings.legal} legalJa={settings.legalJa} />
      )}
      {tab === "emails" && (
        <EmailTemplatesForm templates={settings.emailTemplates} />
      )}
      {tab === "outbox" && (
        <EmailOutboxManager
          rows={outbox}
          providerConfigured={Boolean(
            process.env.RESEND_API_KEY && process.env.EMAIL_FROM
          )}
        />
      )}
    </div>
  );
}
