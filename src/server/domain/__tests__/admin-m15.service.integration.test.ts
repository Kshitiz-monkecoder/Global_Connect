import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const testUrl = process.env.TEST_DATABASE_URL;

describe.skipIf(!testUrl)("admin users/enquiries/reviews service (integration)", () => {
  let prisma: import("@prisma/client").PrismaClient;
  let service: typeof import("@/server/services/admin-m15");
  let queries: typeof import("@/server/queries/admin-m15");
  let actorId: string;
  let tripId: string;
  const profileIds: string[] = [];
  const bookingIds: string[] = [];
  const departureIds: string[] = [];
  const reviewIds: string[] = [];
  const enquiryIds: string[] = [];
  const subscriberIds: string[] = [];

  async function createProfile(label: string, role: "user" | "admin" = "user") {
    const id = randomUUID();
    profileIds.push(id);
    const email = `${label}-${id.slice(0, 8)}@m15.test.local`;
    await prisma.$executeRaw`insert into auth.users (id, email) values (${id}::uuid, ${email})`;
    return prisma.profile.upsert({
      where: { id },
      update: { email, fullName: `M15 ${label}`, role, isActive: true },
      create: {
        id,
        email,
        fullName: `M15 ${label}`,
        role,
        isActive: true,
      },
      select: { id: true, email: true, fullName: true, role: true },
    });
  }

  beforeAll(async () => {
    process.env.DATABASE_URL = testUrl;
    const { PrismaClient } = await import("@prisma/client");
    prisma = new PrismaClient({ datasourceUrl: testUrl });
    service = await import("@/server/services/admin-m15");
    queries = await import("@/server/queries/admin-m15");

    const admin = await prisma.profile.findFirst({
      where: { role: "admin", isActive: true },
      select: { id: true },
    });
    if (!admin) throw new Error("Integration DB needs an admin profile");
    actorId = admin.id;
    const trip = await prisma.trip.findUniqueOrThrow({
      where: { slug: "kerala-backwaters-bliss" },
      select: { id: true },
    });
    tripId = trip.id;
  });

  afterAll(async () => {
    if (!prisma) return;
    if (subscriberIds.length > 0) {
      await prisma.newsletterSubscriber.deleteMany({
        where: { id: { in: subscriberIds } },
      });
    }
    if (enquiryIds.length > 0) {
      await prisma.auditLog.deleteMany({
        where: { entity: "enquiry", entityId: { in: enquiryIds } },
      });
      await prisma.enquiry.deleteMany({ where: { id: { in: enquiryIds } } });
    }
    if (reviewIds.length > 0) {
      await prisma.auditLog.deleteMany({
        where: { entity: "review", entityId: { in: reviewIds } },
      });
      await prisma.review.deleteMany({ where: { id: { in: reviewIds } } });
    }
    if (bookingIds.length > 0) {
      await prisma.booking.deleteMany({ where: { id: { in: bookingIds } } });
    }
    if (departureIds.length > 0) {
      await prisma.departure.deleteMany({
        where: { id: { in: departureIds } },
      });
    }
    if (profileIds.length > 0) {
      await prisma.auditLog.deleteMany({
        where: { entity: "profile", entityId: { in: profileIds } },
      });
      await prisma.profile.deleteMany({ where: { id: { in: profileIds } } });
      for (const id of profileIds) {
        await prisma
          .$executeRaw`delete from auth.users where id = ${id}::uuid`
          .catch(() => {});
      }
    }
    await prisma.$disconnect();
  });

  it("promotes/demotes users with self and last-admin guards", async () => {
    const target = await createProfile("role-target", "user");

    const selfChange = await service.setUserRoleForAdmin(actorId, {
      userId: actorId,
      role: "user",
    });
    expect(selfChange.ok).toBe(false);

    const promote = await service.setUserRoleForAdmin(actorId, {
      userId: target.id,
      role: "admin",
    });
    expect(promote.ok && promote.data.role).toBe("admin");
    expect(
      (await prisma.profile.findUniqueOrThrow({ where: { id: target.id } })).role
    ).toBe("admin");

    const demote = await service.setUserRoleForAdmin(actorId, {
      userId: target.id,
      role: "user",
    });
    expect(demote.ok && demote.data.role).toBe("user");

    const audit = await prisma.auditLog.findMany({
      where: { entity: "profile", entityId: target.id, action: "user.role" },
    });
    expect(audit.length).toBe(2);

    const selfDisable = await service.setUserActiveForAdmin(actorId, {
      userId: actorId,
      isActive: false,
    });
    expect(selfDisable.ok).toBe(false);

    const list = await queries.getAdminUsers({
      q: target.email ?? "",
      role: "",
      status: "active",
      page: 1,
    });
    expect(list.rows.some((row) => row.id === target.id)).toBe(true);
    const stats = await queries.getAdminUserStats();
    expect(stats.total).toBeGreaterThanOrEqual(2);
  });

  it("updates enquiry status/notes and lists newsletter subscribers", async () => {
    const enquiryId = randomUUID();
    enquiryIds.push(enquiryId);
    await prisma.enquiry.create({
      data: {
        id: enquiryId,
        ref: `ENQ-M15-${enquiryId.slice(0, 6)}`,
        name: "Enquiry Tester",
        email: `enquiry-${enquiryId.slice(0, 6)}@m15.test.local`,
        phone: "+919876543210",
        message: "I would like to know more about Kerala.",
        source: "CONTACT",
        status: "NEW",
        tripId,
      },
    });

    const updated = await service.updateEnquiryForAdmin(actorId, {
      id: enquiryId,
      status: "IN_PROGRESS",
      adminNotes: "Called the customer",
    });
    expect(updated.ok && updated.data.status).toBe("IN_PROGRESS");
    const row = await prisma.enquiry.findUniqueOrThrow({
      where: { id: enquiryId },
      select: { status: true, adminNotes: true },
    });
    expect(row).toEqual({ status: "IN_PROGRESS", adminNotes: "Called the customer" });

    const detail = await queries.getAdminEnquiryDetail(enquiryId);
    expect(detail?.adminNotes).toBe("Called the customer");
    expect(detail?.trip?.id).toBe(tripId);

    const list = await queries.getAdminEnquiries({
      status: "IN_PROGRESS",
      source: "CONTACT",
      q: "Kerala",
      page: 1,
    });
    expect(list.rows.some((item) => item.id === enquiryId)).toBe(true);
    const stats = await queries.getAdminEnquiryStats();
    expect(stats.inProgress).toBeGreaterThanOrEqual(1);

    const subscriber = await prisma.newsletterSubscriber.create({
      data: { email: `news-${enquiryId.slice(0, 8)}@m15.test.local` },
      select: { id: true, email: true },
    });
    subscriberIds.push(subscriber.id);
    const newsletter = await queries.getNewsletterSubscribers({
      q: subscriber.email,
      page: 1,
    });
    expect(newsletter.rows.some((item) => item.id === subscriber.id)).toBe(true);
  });

  it("approves/hides/restores reviews and recomputes the trip rating", async () => {
    const departure = await prisma.departure.create({
      data: {
        tripId,
        startDate: new Date(Date.UTC(2037, 0, 1)),
        seatsTotal: 10,
        status: "OPEN",
      },
      select: { id: true },
    });
    departureIds.push(departure.id);
    const booking = await prisma.booking.create({
      data: {
        ref: `GC-R${randomUUID().slice(0, 5).toUpperCase()}`,
        userId: actorId,
        tripId,
        departureId: departure.id,
        adults: 1,
        children: 0,
        currency: "INR",
        pricePerAdult: 1000,
        pricePerChild: 0,
        totalAmount: 1000,
        status: "COMPLETED",
        paymentStatus: "PAID",
        contactName: "Review Tester",
        contactEmail: "m15-review@test.local",
        contactPhone: "+919876543210",
      },
      select: { id: true },
    });
    bookingIds.push(booking.id);

    const review = await prisma.review.create({
      data: {
        tripId,
        userId: actorId,
        bookingId: booking.id,
        rating: 5,
        title: "Great trip",
        body: "A wonderful experience across Kerala.",
        status: "PENDING",
      },
      select: { id: true },
    });
    reviewIds.push(review.id);

    const approved = await service.setReviewStatusForAdmin(actorId, {
      id: review.id,
      action: "approve",
    });
    expect(approved.ok && approved.data.status).toBe("APPROVED");
    const afterApprove = await prisma.trip.findUniqueOrThrow({
      where: { id: tripId },
      select: { ratingAvg: true, reviewCount: true },
    });
    expect(afterApprove.ratingAvg).toBe(5);
    expect(afterApprove.reviewCount).toBe(1);

    const hidden = await service.setReviewStatusForAdmin(actorId, {
      id: review.id,
      action: "hide",
    });
    expect(hidden.ok && hidden.data.status).toBe("HIDDEN");
    const afterHide = await prisma.trip.findUniqueOrThrow({
      where: { id: tripId },
      select: { ratingAvg: true, reviewCount: true },
    });
    expect(afterHide.ratingAvg).toBe(0);
    expect(afterHide.reviewCount).toBe(0);

    const restored = await service.setReviewStatusForAdmin(actorId, {
      id: review.id,
      action: "restore",
    });
    expect(restored.ok && restored.data.status).toBe("PENDING");

    const list = await queries.getAdminReviews({
      status: "PENDING",
      q: "Kerala",
      page: 1,
    });
    expect(list.rows.some((row) => row.id === review.id)).toBe(true);
    const stats = await queries.getAdminReviewStats();
    expect(stats.pending).toBeGreaterThanOrEqual(1);
  });
});
