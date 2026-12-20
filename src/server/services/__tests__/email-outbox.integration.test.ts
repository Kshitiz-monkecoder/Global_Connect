import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const testUrl = process.env.TEST_DATABASE_URL;

describe.skipIf(!testUrl)("email outbox (integration)", () => {
  let prisma: import("@prisma/client").PrismaClient;
  let service: typeof import("@/server/services/email-outbox");
  const createdIds: string[] = [];
  const originalResend = process.env.RESEND_API_KEY;
  const originalFrom = process.env.EMAIL_FROM;

  beforeAll(async () => {
    process.env.DATABASE_URL = testUrl;
    delete process.env.RESEND_API_KEY;
    delete process.env.EMAIL_FROM;
    const { PrismaClient } = await import("@prisma/client");
    prisma = new PrismaClient({ datasourceUrl: testUrl });
    service = await import("@/server/services/email-outbox");
  });

  afterAll(async () => {
    if (prisma) {
      if (createdIds.length > 0) {
        for (const id of createdIds) {
          await prisma.$executeRawUnsafe(
            `delete from public.email_outbox where id = cast('${id}' as uuid)`
          );
        }
      }
      await prisma.$disconnect();
    }
    if (originalResend !== undefined) process.env.RESEND_API_KEY = originalResend;
    else delete process.env.RESEND_API_KEY;
    if (originalFrom !== undefined) process.env.EMAIL_FROM = originalFrom;
    else delete process.env.EMAIL_FROM;
  });

  it("records failures and lets admins resend a failed row", async () => {
    const id = await service.sendEmailNotification(
      "booking_received",
      "client@example.com",
      {
        bookingRef: "GC-TEST01",
        contactName: "Test Traveller",
        tripTitle: "Kerala Backwaters",
        departureDate: "2027-02-10T00:00:00.000Z",
        adults: 2,
        children: 0,
        totalAmount: 45000,
        currency: "INR",
      }
    );
    expect(id).toBeTruthy();
    if (id) createdIds.push(id);

    const rows = await service.listEmailOutboxRows(10);
    const row = rows.find((item) => item.id === id);
    expect(row).toBeTruthy();
    expect(row?.status).toBe("FAILED");
    expect(row?.attempts).toBe(1);
    expect(row?.lastError).toContain("RESEND_API_KEY");

    const queued = await service.resendFailedOutboxRow(id!);
    expect(queued).toBe(true);
    const afterRows = await service.listEmailOutboxRows(10);
    const reset = afterRows.find((item) => item.id === id);
    expect(reset?.status).toBe("PENDING");
    expect(reset?.lastError).toBeNull();
  });

  it("skips invalid recipients", async () => {
    const id = await service.sendEmailNotification(
      "booking_received",
      "not-an-email",
      {
        bookingRef: "GC-TEST02",
        contactName: "Test",
        tripTitle: "Trip",
        departureDate: "2027-02-10T00:00:00.000Z",
        adults: 1,
        children: 0,
        totalAmount: 1000,
        currency: "INR",
      }
    );
    expect(id).toBeNull();
  });
});
