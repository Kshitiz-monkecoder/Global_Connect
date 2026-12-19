import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { getPrisma } from "@/lib/prisma";
import { messages } from "@/lib/messages";
import {
  isSpamSubmission,
  submitEnquiry,
  subscribeNewsletter,
  type SubmitEnquiryInput,
} from "@/server/services/enquiries";

const TEST_DATABASE_URL = process.env.TEST_DATABASE_URL;
const suite = TEST_DATABASE_URL ? describe : describe.skip;
const TRIP_SLUG = "kerala-backwaters-bliss";

function unique(prefix: string): string {
  return `${prefix}-${randomUUID().slice(0, 8)}`;
}

async function createProfile(label: string) {
  const id = randomUUID();
  const email = `${label}-${id.slice(0, 8)}@test.local`;
  await getPrisma().$executeRaw`
    insert into auth.users (id, email)
    values (${id}::uuid, ${email})
  `;
  return getPrisma().profile.upsert({
    where: { id },
    update: {},
    create: { id, email, fullName: `Test ${label}`, role: "user" },
  });
}

function baseEnquiry(overrides: Partial<SubmitEnquiryInput> = {}): SubmitEnquiryInput {
  const now = Date.now();
  return {
    source: "CONTACT",
    topic: "General Enquiries",
    name: "Test Visitor",
    email: `${unique("contact")}@test.local`,
    phone: "+91 98765 43210",
    message: "I would like to know more about your India trips.",
    website: "",
    startedAt: now - 5000,
    ipHash: unique("ip"),
    userId: null,
    ...overrides,
  } as SubmitEnquiryInput;
}

suite("enquiry and newsletter services integration", () => {
  beforeAll(() => {
    process.env.DATABASE_URL = TEST_DATABASE_URL;
  });

  afterAll(async () => {
    try {
      await getPrisma().$disconnect();
    } catch {
      // ignore
    }
  });

  it("detects honeypot and too-fast submissions", () => {
    expect(
      isSpamSubmission({
        website: "spam.example",
        startedAt: Date.now() - 5000,
      })
    ).toBe(true);
    expect(
      isSpamSubmission({ website: "", startedAt: Date.now() - 500 })
    ).toBe(true);
    expect(
      isSpamSubmission({ website: "", startedAt: Date.now() - 5000 })
    ).toBe(false);
  });

  it("creates one CONTACT enquiry with ref, ip hash, normalised phone and topic", async () => {
    const input = baseEnquiry({
      phone: "09876543210",
      topic: "Visa Assistance",
    });
    const result = await submitEnquiry(input);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data.ref).toMatch(/^ENQ-\d{6}$/);

    const row = await getPrisma().enquiry.findUniqueOrThrow({
      where: { id: result.data.id },
    });
    expect(row.source).toBe("CONTACT");
    expect(row.name).toBe("Test Visitor");
    expect(row.email).toBe(input.email.toLowerCase());
    expect(row.phone).toBe("+919876543210");
    expect(row.message).toContain("Topic: Visa Assistance");
    expect(row.message).toContain(input.message);
    const raw = await getPrisma().$queryRaw<
      Array<{ ip_hash: string | null; ref: string | null }>
    >`
      select ip_hash, ref from public.enquiries where id = ${row.id}::uuid
    `;
    expect(raw[0]?.ip_hash).toBe(input.ipHash);
    expect(raw[0]?.ref).toBe(result.data.ref);
  });

  it("creates one TRIP enquiry linked to a published trip and optional user", async () => {
    const user = await createProfile("trip-enquiry");
    const trip = await getPrisma().trip.findUniqueOrThrow({
      where: { slug: TRIP_SLUG },
      select: { id: true },
    });
    const input = baseEnquiry({
      source: "TRIP",
      tripId: trip.id,
      userId: user.id,
      email: `${unique("trip")}@test.local`,
      message: "Is the March departure available for a family of four?",
    } as Partial<SubmitEnquiryInput>);
    const result = await submitEnquiry(input);
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    const row = await getPrisma().enquiry.findUniqueOrThrow({
      where: { id: result.data.id },
    });
    expect(row.source).toBe("TRIP");
    expect(row.tripId).toBe(trip.id);
    expect(row.userId).toBe(user.id);
    expect(row.message).not.toContain("Topic:");
  });

  it("creates one PLAN enquiry with structured trip details", async () => {
    const input = baseEnquiry({
      source: "PLAN",
      country: "Japan",
      month: "Apr",
      tripLength: "8–10 days",
      currency: "JPY",
      budgetBand: "¥200,000 – ¥300,000",
      travellers: 3,
      interests: ["Culture & heritage", "Food"],
      message: "We would love a relaxed cherry blossom itinerary.",
    } as Partial<SubmitEnquiryInput>);
    const result = await submitEnquiry(input);
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    const row = await getPrisma().enquiry.findUniqueOrThrow({
      where: { id: result.data.id },
    });
    expect(row.source).toBe("PLAN");
    expect(row.message).toContain("Country: Japan");
    expect(row.message).toContain("Approximate month: Apr");
    expect(row.message).toContain("Trip length: 8–10 days");
    expect(row.message).toContain("Budget: ¥200,000 – ¥300,000 (JPY)");
    expect(row.message).toContain("Travellers: 3");
    expect(row.message).toContain("Interests: Culture & heritage, Food");
  });

  it("rejects honeypot, too-fast and 6th-in-an-hour enquiries politely", async () => {
    const email = `${unique("spam")}@test.local`;
    const ipHash = unique("spam-ip");

    const honeypot = await submitEnquiry(
      baseEnquiry({ email, ipHash, website: "http://spam.example" })
    );
    expect(honeypot.ok).toBe(false);
    if (!honeypot.ok) expect(honeypot.error).toBe(messages.enquiry.spamFailure());

    const tooFast = await submitEnquiry(
      baseEnquiry({ email, ipHash, startedAt: Date.now() - 500 })
    );
    expect(tooFast.ok).toBe(false);
    if (!tooFast.ok) expect(tooFast.error).toBe(messages.enquiry.spamFailure());

    for (let i = 0; i < 5; i += 1) {
      const result = await submitEnquiry(
        baseEnquiry({
          email: `${unique(`rate-${i}`)}@test.local`,
          ipHash,
          startedAt: Date.now() - 5000,
        })
      );
      expect(result.ok).toBe(true);
    }

    const sixthSameIp = await submitEnquiry(
      baseEnquiry({
        email: `${unique("rate-sixth")}@test.local`,
        ipHash,
      })
    );
    expect(sixthSameIp.ok).toBe(false);
    if (!sixthSameIp.ok) {
      expect(sixthSameIp.error).toBe(messages.enquiry.spamFailure());
    }

    const count = await getPrisma().$queryRaw<Array<{ count: number }>>`
      select count(*)::int as count from public.enquiries where ip_hash = ${ipHash}
    `;
    expect(count[0]?.count).toBe(5);
  });

  it("handles newsletter subscribe, duplicate, spam and rate limit", async () => {
    const email = `${unique("news")}@test.local`;
    const ipHash = unique("news-ip");

    const first = await subscribeNewsletter({
      email,
      website: "",
      startedAt: Date.now() - 5000,
      ipHash,
    });
    expect(first).toEqual({
      ok: true,
      data: { alreadySubscribed: false, email: email.toLowerCase() },
    });

    const duplicate = await subscribeNewsletter({
      email: email.toUpperCase(),
      website: "",
      startedAt: Date.now() - 5000,
      ipHash,
    });
    expect(duplicate).toEqual({
      ok: true,
      data: { alreadySubscribed: true, email: email.toLowerCase() },
    });
    const rows = await getPrisma().$queryRaw<Array<{ ip_hash: string | null }>>`
      select ip_hash from public.newsletter_subscribers where email = ${email.toLowerCase()}
    `;
    expect(rows).toHaveLength(1);
    expect(rows[0]?.ip_hash).toBe(ipHash);

    const honeypot = await subscribeNewsletter({
      email: `${unique("news-h")}@test.local`,
      website: "spam",
      startedAt: Date.now() - 5000,
      ipHash,
    });
    expect(honeypot.ok).toBe(false);
    if (!honeypot.ok) expect(honeypot.error).toBe(messages.enquiry.spamFailure());

    const tooFast = await subscribeNewsletter({
      email: `${unique("news-f")}@test.local`,
      website: "",
      startedAt: Date.now() - 200,
      ipHash,
    });
    expect(tooFast.ok).toBe(false);

    const rateIp = unique("news-rate-ip");
    for (let i = 0; i < 5; i += 1) {
      const result = await subscribeNewsletter({
        email: `${unique(`news-rate-${i}`)}@test.local`,
        website: "",
        startedAt: Date.now() - 5000,
        ipHash: rateIp,
      });
      expect(result.ok).toBe(true);
    }
    const sixth = await subscribeNewsletter({
      email: `${unique("news-rate-sixth")}@test.local`,
      website: "",
      startedAt: Date.now() - 5000,
      ipHash: rateIp,
    });
    expect(sixth.ok).toBe(false);
    if (!sixth.ok) expect(sixth.error).toBe(messages.newsletter.rateLimited());
  });
});
