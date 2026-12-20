// Rich, idempotent demo seed for testing the admin dashboard and admin pages.
//
//   npm run db:seed:content   (first, if you haven't seeded trips/countries)
//   npm run db:seed:demo
//
// Requires in .env.local:
//   NEXT_PUBLIC_SUPABASE_URL, DATABASE_URL, SUPABASE_SERVICE_ROLE_KEY
//   and at least one admin profile (npm run db:seed).
//
// Re-running this script replaces only its own demo rows (GC-DEMO-* bookings,
// ENQ-DEMO-* enquiries, demo departures/draft trip/audit logs/newsletter rows)
// and reuses/creates the demo client accounts listed at the end.

import { PrismaClient } from "@prisma/client";
import { createClient } from "@supabase/supabase-js";

const DAY = 86_400_000;
const now = new Date();
const daysAgo = (days) => new Date(now.getTime() - days * DAY);

const DEMO_PASSWORD = "DemoPass123!";
const DEMO_TRIP_ID = "a4000001-0000-4000-8000-000000000001";
const DEMO_TRIP_SLUG = "demo-dashboard-draft";
const DEMO_BOOKING_SERIES = "b0000001";
const DEMO_PAYMENT_SERIES = "c0000001";
const DEMO_DEPARTURE_SERIES = "d0000001";
const DEMO_TRAVELLER_SERIES = "f0000001";
const DEMO_REVIEW_SERIES = "a1000001";
const DEMO_NOTE_SERIES = "a2000001";
const DEMO_ENQUIRY_SERIES = "e0000001";
const DEMO_AUDIT_SERIES = "a3000001";

const demoUserSpecs = [
  {
    email: "demo.client1@globalconnect.test",
    fullName: "Aarav Sharma",
    phone: "+91 98765 40001",
    currency: "INR",
  },
  {
    email: "demo.client2@globalconnect.test",
    fullName: "Priya Patel",
    phone: "+91 98765 40002",
    currency: "JPY",
  },
  {
    email: "demo.client3@globalconnect.test",
    fullName: "Rohan Mehta",
    phone: "+91 98765 40003",
    currency: "INR",
  },
  {
    email: "demo.client4@globalconnect.test",
    fullName: "Yuki Tanaka",
    phone: "+81 90 4000 0004",
    currency: "JPY",
  },
  {
    email: "demo.client5@globalconnect.test",
    fullName: "Ananya Iyer",
    phone: "+91 98765 40005",
    currency: "INR",
  },
];

const demoNewsletterEmails = [
  "demo.subscriber1@globalconnect.test",
  "demo.subscriber2@globalconnect.test",
  "demo.subscriber3@globalconnect.test",
  "demo.subscriber4@globalconnect.test",
  "demo.subscriber5@globalconnect.test",
];

function fixedUuid(series, index) {
  return `${series}-0000-4000-8000-${String(index).padStart(12, "0")}`;
}

function dateOnlyOffset(days) {
  const date = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
  );
  date.setUTCDate(date.getUTCDate() + days);
  return date;
}

function fail(message) {
  throw new Error(message);
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url) fail("Missing NEXT_PUBLIC_SUPABASE_URL");
if (!serviceRoleKey) fail("Missing SUPABASE_SERVICE_ROLE_KEY");

const supabase = createClient(url, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});
const prisma = new PrismaClient();

async function listAllAuthUsers() {
  const users = [];
  let page = 1;
  const perPage = 1000;
  for (;;) {
    const { data, error } = await supabase.auth.admin.listUsers({
      page,
      perPage,
    });
    if (error) fail(`Supabase listUsers failed: ${error.message}`);
    users.push(...data.users);
    if (data.users.length < perPage) break;
    page += 1;
  }
  return users;
}

async function ensureDemoUser(spec, authUsersByEmail) {
  let user = authUsersByEmail.get(spec.email.toLowerCase());
  if (!user) {
    const { data, error } = await supabase.auth.admin.createUser({
      email: spec.email,
      password: DEMO_PASSWORD,
      email_confirm: true,
      user_metadata: { full_name: spec.fullName, phone: spec.phone },
    });
    if (error) fail(`Could not create ${spec.email}: ${error.message}`);
    user = data.user;
    authUsersByEmail.set(spec.email.toLowerCase(), user);
    console.log(`Created demo auth user ${spec.email}`);
  }

  await prisma.profile.upsert({
    where: { id: user.id },
    update: {
      email: spec.email,
      fullName: spec.fullName,
      phone: spec.phone,
      role: "user",
      isActive: true,
      provider: "email",
      preferredCurrency: spec.currency,
    },
    create: {
      id: user.id,
      email: spec.email,
      fullName: spec.fullName,
      phone: spec.phone,
      role: "user",
      isActive: true,
      provider: "email",
      preferredCurrency: spec.currency,
    },
  });

  return {
    id: user.id,
    email: spec.email,
    fullName: spec.fullName,
    phone: spec.phone,
    currency: spec.currency,
  };
}

async function main() {
  if (!process.env.DATABASE_URL) fail("Missing DATABASE_URL in .env.local");

  const admin = await prisma.profile.findFirst({
    where: { role: "admin", isActive: true },
    orderBy: { createdAt: "asc" },
    select: { id: true, fullName: true, email: true },
  });
  if (!admin) {
    fail("No active admin profile found. Run `npm run db:seed` first.");
  }

  const trips = await prisma.trip.findMany({
    where: { status: "PUBLISHED" },
    include: { prices: true, country: true },
    orderBy: [{ sortOrder: "asc" }, { title: "asc" }],
  });
  const indiaTrips = trips.filter((trip) => trip.country.slug === "india");
  const japanTrips = trips.filter((trip) => trip.country.slug === "japan");
  if (indiaTrips.length === 0 || japanTrips.length === 0) {
    fail(
      "Need published India and Japan trips with prices. Run `npm run db:seed:content` first."
    );
  }

  const tripCycle = [
    indiaTrips[0],
    japanTrips[0],
    indiaTrips[1] ?? indiaTrips[0],
    japanTrips[1] ?? japanTrips[0],
  ];
  for (const trip of tripCycle) {
    for (const currency of ["INR", "JPY"]) {
      if (!trip.prices.some((price) => price.currency === currency)) {
        fail(`Trip "${trip.title}" is missing a ${currency} price.`);
      }
    }
  }

  const authUsers = await listAllAuthUsers();
  const byEmail = new Map(
    authUsers
      .filter((user) => user.email)
      .map((user) => [user.email.toLowerCase(), user])
  );
  const demoUsers = [];
  for (const spec of demoUserSpecs) {
    demoUsers.push(await ensureDemoUser(spec, byEmail));
  }

  // ---- Clean up only previous demo rows ---------------------------------
  await prisma.booking.deleteMany({
    where: {
      OR: [
        { ref: { startsWith: "GC-DEMO-" } },
        { idempotencyKey: { startsWith: "demo-seed-" } },
      ],
    },
  });
  await prisma.enquiry.deleteMany({
    where: { ref: { startsWith: "ENQ-DEMO-" } },
  });
  const seriesIds = (series, count = 40) =>
    Array.from({ length: count }, (_, index) => fixedUuid(series, index + 1));
  await prisma.auditLog.deleteMany({
    where: { id: { in: seriesIds(DEMO_AUDIT_SERIES) } },
  });
  await prisma.newsletterSubscriber.deleteMany({
    where: { email: { in: demoNewsletterEmails } },
  });
  await prisma.trip.deleteMany({ where: { slug: DEMO_TRIP_SLUG } });
  await prisma.departure.deleteMany({
    where: { id: { in: seriesIds(DEMO_DEPARTURE_SERIES) } },
  });

  // ---- Demo draft trip (populates "no open departures" queue) -----------
  await prisma.trip.create({
    data: {
      id: DEMO_TRIP_ID,
      slug: DEMO_TRIP_SLUG,
      countryId: indiaTrips[0].countryId,
      title: "Demo Dashboard Draft Trip",
      route: "Sample city • Sample hills",
      summary: "A draft trip seeded only to test admin listing and queues.",
      about:
        "This draft trip intentionally has no open departures so the admin dashboard's attention queue is populated. Feel free to edit or delete it.",
      heroImage: indiaTrips[0].heroImage,
      nights: 3,
      days: 4,
      status: "DRAFT",
      featured: false,
      sortOrder: 999,
    },
  });

  // ---- Departures -------------------------------------------------------
  let departureSeq = 0;
  const departureIds = [];
  async function createDemoDeparture(tripId, preferredOffset, options) {
    let offset = preferredOffset;
    const step = preferredOffset >= 0 ? 1 : -1;
    let date = dateOnlyOffset(offset);
    let existing = await prisma.departure.findUnique({
      where: { tripId_startDate: { tripId, startDate: date } },
      select: { id: true },
    });
    while (existing && Math.abs(offset - preferredOffset) < 45) {
      offset += step;
      date = dateOnlyOffset(offset);
      existing = await prisma.departure.findUnique({
        where: { tripId_startDate: { tripId, startDate: date } },
        select: { id: true },
      });
    }
    departureSeq += 1;
    const id = fixedUuid(DEMO_DEPARTURE_SERIES, departureSeq);
    departureIds.push(id);
    return prisma.departure.create({
      data: {
        id,
        tripId,
        startDate: date,
        seatsTotal: options.seatsTotal,
        seatsBooked: options.seatsBooked ?? 0,
        status: options.status ?? "OPEN",
        ...(options.priceOverrides
          ? { priceOverrides: options.priceOverrides }
          : {}),
      },
    });
  }

  const depSoonIndia = await createDemoDeparture(tripCycle[0].id, 5, {
    seatsTotal: 20,
    seatsBooked: 6,
  });
  const depSoonJapan = await createDemoDeparture(tripCycle[1].id, 9, {
    seatsTotal: 18,
    seatsBooked: 5,
  });
  const depLow = await createDemoDeparture(tripCycle[2].id, 7, {
    seatsTotal: 10,
    seatsBooked: 8, // 2 seats left -> low-seats attention queue
  });
  const depFutureA = await createDemoDeparture(tripCycle[0].id, 30, {
    seatsTotal: 16,
    seatsBooked: 1,
  });
  const depStale = await createDemoDeparture(tripCycle[2].id, 22, {
    seatsTotal: 16,
    seatsBooked: 0,
  });
  const depCancelled = await createDemoDeparture(tripCycle[2].id, 25, {
    seatsTotal: 16,
    seatsBooked: 0,
  });
  const depCancelledJapan = await createDemoDeparture(tripCycle[3].id, 27, {
    seatsTotal: 16,
    seatsBooked: 0,
  });
  const depJapan2Future = await createDemoDeparture(tripCycle[3].id, 35, {
    seatsTotal: 16,
    seatsBooked: 2,
  });
  const depPast1 = await createDemoDeparture(tripCycle[2].id, -25, {
    seatsTotal: 12,
    seatsBooked: 12,
    status: "CLOSED",
  });
  const depPast2 = await createDemoDeparture(tripCycle[1].id, -60, {
    seatsTotal: 12,
    seatsBooked: 12,
    status: "CLOSED",
  });
  const depPast3 = await createDemoDeparture(tripCycle[0].id, -95, {
    seatsTotal: 12,
    seatsBooked: 12,
    status: "CLOSED",
  });
  const depPast4 = await createDemoDeparture(tripCycle[0].id, -40, {
    seatsTotal: 12,
    seatsBooked: 12,
    status: "CLOSED",
  });

  // ---- Bookings + travellers + payments + reviews -----------------------
  const bookingSpecs = [
    {
      ref: "GC-DEMO-001",
      user: 0,
      trip: 0,
      departure: depPast3,
      createdDaysAgo: 120,
      status: "COMPLETED",
      paymentStatus: "PAID",
      currency: "INR",
      adults: 2,
      children: 0,
      payments: [
        { kind: "PAYMENT", fraction: 1, paidDaysAgo: 118, method: "UPI" },
      ],
      review: {
        status: "APPROVED",
        rating: 5,
        title: "Memorable Kerala trip",
        body: "The houseboat night and Munnar tea hills were the highlight of our year. Everything was arranged smoothly.",
        createdDaysAgo: 90,
      },
    },
    {
      ref: "GC-DEMO-002",
      user: 1,
      trip: 1,
      departure: depPast2,
      createdDaysAgo: 80,
      status: "COMPLETED",
      paymentStatus: "PAID",
      currency: "JPY",
      adults: 2,
      children: 1,
      payments: [
        { kind: "PAYMENT", fraction: 1, paidDaysAgo: 78, method: "CARD" },
      ],
      review: {
        status: "APPROVED",
        rating: 4,
        title: "Beautiful Japan itinerary",
        body: "Great mix of Tokyo and Kyoto. The trains were easy and the local guide was excellent.",
        createdDaysAgo: 55,
      },
    },
    {
      ref: "GC-DEMO-003",
      user: 2,
      trip: 2,
      departure: depPast1,
      createdDaysAgo: 45,
      status: "COMPLETED",
      paymentStatus: "PAID",
      currency: "INR",
      adults: 1,
      children: 0,
      payments: [
        {
          kind: "PAYMENT",
          fraction: 1,
          paidDaysAgo: 43,
          method: "BANK_TRANSFER",
        },
      ],
      review: {
        status: "PENDING",
        rating: 5,
        title: "Loved it",
        body: "Smooth arrangements from start to finish. Waiting to share this with other travellers.",
        createdDaysAgo: 15,
      },
      note: {
        body: "Client asked for an early airport pickup — confirmed with the local team.",
        createdDaysAgo: 44,
      },
    },
    {
      ref: "GC-DEMO-004",
      user: 0,
      trip: 2,
      departure: depCancelled,
      createdDaysAgo: 35,
      status: "CANCELLED",
      paymentStatus: "REFUNDED",
      currency: "INR",
      adults: 1,
      children: 0,
      cancelledReason: "Change of plans",
      cancelledDaysAgo: 33,
      payments: [
        { kind: "PAYMENT", fraction: 1, paidDaysAgo: 34, method: "UPI" },
        {
          kind: "REFUND",
          fraction: 1,
          paidDaysAgo: 33,
          method: "UPI",
          note: "Cancelled by client before departure",
        },
      ],
    },
    {
      ref: "GC-DEMO-005",
      user: 3,
      trip: 3,
      departure: depCancelledJapan,
      createdDaysAgo: 55,
      status: "CANCELLED",
      paymentStatus: "UNPAID",
      currency: "JPY",
      adults: 2,
      children: 0,
      cancelledReason: "Visa delay",
      cancelledDaysAgo: 54,
    },
    {
      ref: "GC-DEMO-006",
      user: 4,
      trip: 0,
      departure: depPast4,
      createdDaysAgo: 55,
      status: "COMPLETED",
      paymentStatus: "PAID",
      currency: "INR",
      adults: 2,
      children: 0,
      payments: [
        { kind: "PAYMENT", fraction: 1, paidDaysAgo: 53, method: "CASH" },
      ],
      review: {
        status: "HIDDEN",
        rating: 2,
        title: "Not as expected",
        body: "Hotel location was less central than we hoped. The support team helped us move on day two.",
        createdDaysAgo: 30,
      },
    },
    {
      ref: "GC-DEMO-007",
      user: 0,
      trip: 0,
      departure: depSoonIndia,
      createdDaysAgo: 18,
      status: "CONFIRMED",
      paymentStatus: "PARTIAL",
      currency: "INR",
      adults: 2,
      children: 0,
      specialRequests: "Vegetarian meals, early check-in if possible.",
      payments: [
        { kind: "PAYMENT", fraction: 0.4, paidDaysAgo: 17, method: "UPI" },
      ],
      note: {
        body: "Payment link shared for the balance; departure is within two weeks.",
        createdDaysAgo: 16,
      },
    },
    {
      ref: "GC-DEMO-008",
      user: 1,
      trip: 1,
      departure: depSoonJapan,
      createdDaysAgo: 12,
      status: "CONFIRMED",
      paymentStatus: "PAID",
      currency: "JPY",
      adults: 2,
      children: 0,
      payments: [
        { kind: "PAYMENT", fraction: 1, paidDaysAgo: 10, method: "CARD" },
      ],
    },
    {
      ref: "GC-DEMO-009",
      user: 2,
      trip: 2,
      departure: depLow,
      createdDaysAgo: 8,
      status: "CONFIRMED",
      paymentStatus: "UNPAID",
      currency: "INR",
      adults: 2,
      children: 0,
    },
    {
      ref: "GC-DEMO-010",
      user: 3,
      trip: 0,
      departure: depFutureA,
      createdDaysAgo: 5,
      status: "CONFIRMED",
      paymentStatus: "PARTIAL",
      currency: "INR",
      adults: 1,
      children: 0,
      payments: [
        {
          kind: "PAYMENT",
          fraction: 0.5,
          paidDaysAgo: 4,
          method: "BANK_TRANSFER",
        },
      ],
    },
    {
      ref: "GC-DEMO-011",
      user: 4,
      trip: 2,
      departure: depStale,
      createdDaysAgo: 2.5,
      status: "PENDING",
      paymentStatus: "UNPAID",
      currency: "INR",
      adults: 1,
      children: 1,
    },
    {
      ref: "GC-DEMO-012",
      user: 1,
      trip: 3,
      departure: depJapan2Future,
      createdDaysAgo: 1.2,
      status: "PENDING",
      paymentStatus: "UNPAID",
      currency: "JPY",
      adults: 2,
      children: 0,
    },
    {
      ref: "GC-DEMO-013",
      user: 4,
      trip: 2,
      departure: depLow,
      createdDaysAgo: 0.5,
      status: "PENDING",
      paymentStatus: "UNPAID",
      currency: "INR",
      adults: 1,
      children: 0,
    },
    {
      ref: "GC-DEMO-014",
      user: 3,
      trip: 3,
      departure: depJapan2Future,
      createdDaysAgo: 0.1,
      status: "PENDING",
      paymentStatus: "UNPAID",
      currency: "JPY",
      adults: 3,
      children: 0,
    },
    {
      ref: "GC-DEMO-015",
      user: 0,
      trip: 0,
      departure: depSoonIndia,
      createdDaysAgo: 0.05,
      status: "CONFIRMED",
      paymentStatus: "PAID",
      currency: "INR",
      adults: 2,
      children: 1,
      payments: [
        { kind: "PAYMENT", fraction: 1, paidDaysAgo: 0.04, method: "UPI" },
      ],
    },
    {
      ref: "GC-DEMO-016",
      user: 1,
      trip: 3,
      departure: depJapan2Future,
      createdDaysAgo: 3,
      status: "CONFIRMED",
      paymentStatus: "PARTIAL",
      currency: "JPY",
      adults: 1,
      children: 0,
      payments: [
        { kind: "PAYMENT", fraction: 0.5, paidDaysAgo: 2, method: "CARD" },
      ],
    },
    {
      ref: "GC-DEMO-017",
      user: 2,
      trip: 2,
      departure: depCancelled,
      createdDaysAgo: 6,
      status: "CANCELLED",
      paymentStatus: "UNPAID",
      currency: "INR",
      adults: 1,
      children: 0,
      cancelledReason: "Found a different date",
      cancelledDaysAgo: 5,
    },
    {
      ref: "GC-DEMO-018",
      user: 3,
      trip: 3,
      departure: depJapan2Future,
      createdDaysAgo: 40,
      status: "CONFIRMED",
      paymentStatus: "PAID",
      currency: "JPY",
      adults: 2,
      children: 0,
      payments: [
        {
          kind: "PAYMENT",
          fraction: 1,
          paidDaysAgo: 38,
          method: "BANK_TRANSFER",
        },
      ],
    },
  ];

  let travellerSeq = 0;
  let paymentSeq = 0;
  let reviewSeq = 0;
  let noteSeq = 0;
  const createdBookings = [];
  const createdPaymentIds = [];
  const createdReviewIds = [];

  for (let index = 0; index < bookingSpecs.length; index += 1) {
    const spec = bookingSpecs[index];
    const trip = tripCycle[spec.trip];
    const price = trip.prices.find((item) => item.currency === spec.currency);
    if (!price) fail(`Missing ${spec.currency} price for ${trip.title}`);
    const totalAmount =
      spec.adults * price.adult + spec.children * price.child;
    const user = demoUsers[spec.user];
    const bookingId = fixedUuid(DEMO_BOOKING_SERIES, index + 1);
    const createdAt = daysAgo(spec.createdDaysAgo);
    const cancelledAt =
      spec.cancelledDaysAgo !== undefined
        ? daysAgo(spec.cancelledDaysAgo)
        : null;

    await prisma.booking.create({
      data: {
        id: bookingId,
        ref: spec.ref,
        idempotencyKey: `demo-seed-${String(index + 1).padStart(3, "0")}`,
        userId: user.id,
        tripId: trip.id,
        departureId: spec.departure.id,
        adults: spec.adults,
        children: spec.children,
        currency: spec.currency,
        pricePerAdult: price.adult,
        pricePerChild: price.child,
        totalAmount,
        status: spec.status,
        paymentStatus: spec.paymentStatus,
        contactName: user.fullName,
        contactEmail: user.email,
        contactPhone: user.phone,
        specialRequests: spec.specialRequests ?? null,
        cancelledReason: spec.cancelledReason ?? null,
        cancelledAt,
        createdAt,
        updatedAt: cancelledAt ?? createdAt,
      },
    });
    createdBookings.push({ id: bookingId, ref: spec.ref });

    const nationality =
      trip.country.code === "JP" ? "Japan" : "India";
    const [firstName, ...rest] = user.fullName.split(" ");
    const surname = rest.join(" ");
    for (let person = 0; person < spec.adults; person += 1) {
      travellerSeq += 1;
      await prisma.traveller.create({
        data: {
          id: fixedUuid(DEMO_TRAVELLER_SERIES, travellerSeq),
          bookingId,
          fullName:
            person === 0
              ? user.fullName
              : `${firstName} ${surname} Guest ${person + 1}`.trim(),
          age: 28 + ((index + person) % 22),
          kind: "ADULT",
          passportNumber: `DEMO-P${String(index + 1).padStart(2, "0")}${person + 1}`,
          nationality,
        },
      });
    }
    for (let child = 0; child < spec.children; child += 1) {
      travellerSeq += 1;
      await prisma.traveller.create({
        data: {
          id: fixedUuid(DEMO_TRAVELLER_SERIES, travellerSeq),
          bookingId,
          fullName: `${firstName} ${surname} Child ${child + 1}`.trim(),
          age: 7 + ((index + child) % 5),
          kind: "CHILD",
          passportNumber: null,
          nationality,
        },
      });
    }

    for (const payment of spec.payments ?? []) {
      paymentSeq += 1;
      const isRefund = payment.kind === "REFUND";
      const amount =
        payment.fraction === 1
          ? totalAmount
          : Math.max(
              1,
              Math.round(totalAmount * (payment.fraction ?? 1))
            );
      const paidAt = daysAgo(payment.paidDaysAgo);
      const paymentId = fixedUuid(DEMO_PAYMENT_SERIES, paymentSeq);
      createdPaymentIds.push(paymentId);
      await prisma.payment.create({
        data: {
          id: paymentId,
          bookingId,
          currency: spec.currency,
          amount,
          kind: payment.kind,
          method: payment.method,
          reference: isRefund
            ? `DEMO-REF-${String(paymentSeq).padStart(3, "0")}`
            : `DEMO-PAY-${String(paymentSeq).padStart(3, "0")}`,
          note: payment.note ?? null,
          paidAt,
          recordedById: admin.id,
          createdAt: paidAt,
          updatedAt: paidAt,
        },
      });
    }

    if (spec.review) {
      reviewSeq += 1;
      const reviewId = fixedUuid(DEMO_REVIEW_SERIES, reviewSeq);
      createdReviewIds.push(reviewId);
      const reviewCreatedAt = daysAgo(spec.review.createdDaysAgo);
      await prisma.review.create({
        data: {
          id: reviewId,
          tripId: trip.id,
          userId: user.id,
          bookingId,
          rating: spec.review.rating,
          title: spec.review.title,
          body: spec.review.body,
          status: spec.review.status,
          createdAt: reviewCreatedAt,
          updatedAt: reviewCreatedAt,
        },
      });
    }

    if (spec.note) {
      noteSeq += 1;
      const noteAt = daysAgo(spec.note.createdDaysAgo);
      await prisma.bookingNote.create({
        data: {
          id: fixedUuid(DEMO_NOTE_SERIES, noteSeq),
          bookingId,
          authorId: admin.id,
          body: spec.note.body,
          createdAt: noteAt,
        },
      });
    }
  }

  // ---- Enquiries --------------------------------------------------------
  const enquirySpecs = [
    {
      ref: "ENQ-DEMO-001",
      name: "Priya Sharma",
      email: "demo.enquiry1@globalconnect.test",
      phone: "+91 98111 22001",
      source: "CONTACT",
      status: "NEW",
      message:
        "Hi, I would like to know more about your India trips for a family of four in February.",
      createdDaysAgo: 0.1,
      userId: demoUsers[0].id,
    },
    {
      ref: "ENQ-DEMO-002",
      name: "Rohan Mehta",
      email: "demo.enquiry2@globalconnect.test",
      phone: "+91 98111 22002",
      source: "TRIP",
      status: "NEW",
      message: "Are there vegetarians meals available on this departure?",
      createdDaysAgo: 0.4,
      tripId: tripCycle[0].id,
      userId: demoUsers[2].id,
    },
    {
      ref: "ENQ-DEMO-003",
      name: "Sakura Ito",
      email: "demo.enquiry3@globalconnect.test",
      phone: "+81 90 2200 0003",
      source: "PLAN",
      status: "NEW",
      message:
        "Country: Japan\nApprox month: March\nTrip length: 7–9 days\nCurrency: JPY\nBudget band: ¥200,000–¥350,000\nTravellers: 2\nInterests: Culture, Food",
      createdDaysAgo: 1.5,
    },
    {
      ref: "ENQ-DEMO-004",
      name: "Neha Kapoor",
      email: "demo.enquiry4@globalconnect.test",
      phone: "+91 98111 22004",
      source: "CONTACT",
      status: "IN_PROGRESS",
      message: "Can you arrange airport pickup for an early morning arrival?",
      adminNotes: "Replied with transfer options; awaiting arrival time.",
      createdDaysAgo: 3,
      updatedDaysAgo: 2.2,
      userId: demoUsers[4].id,
    },
    {
      ref: "ENQ-DEMO-005",
      name: "Arjun Rao",
      email: "demo.enquiry5@globalconnect.test",
      phone: "+91 98111 22005",
      source: "TRIP",
      status: "IN_PROGRESS",
      message: "Is this trip suitable for senior travellers?",
      adminNotes: "Shared itinerary notes; checking hotel lift access.",
      createdDaysAgo: 6,
      updatedDaysAgo: 5.1,
      tripId: tripCycle[1].id,
    },
    {
      ref: "ENQ-DEMO-006",
      name: "Meera Nair",
      email: "demo.enquiry6@globalconnect.test",
      phone: "+91 98111 22006",
      source: "CONTACT",
      status: "RESOLVED",
      message: "Do you offer custom itineraries for honeymoon trips?",
      adminNotes: "Closed after phone consultation; sent honeymoon ideas.",
      createdDaysAgo: 12,
      updatedDaysAgo: 11,
      userId: demoUsers[0].id,
    },
    {
      ref: "ENQ-DEMO-007",
      name: "Kenji Sato",
      email: "demo.enquiry7@globalconnect.test",
      phone: "+81 90 2200 0007",
      source: "PLAN",
      status: "RESOLVED",
      message:
        "Country: Both\nApprox month: November\nTrip length: 10–14 days\nCurrency: JPY\nBudget band: ¥500,000+\nTravellers: 2\nInterests: Culture, Nature",
      adminNotes: "Sent combined India + Japan proposal.",
      createdDaysAgo: 25,
      updatedDaysAgo: 23,
    },
    {
      ref: "ENQ-DEMO-008",
      name: "Divya Shah",
      email: "demo.enquiry8@globalconnect.test",
      phone: "+91 98111 22008",
      source: "CONTACT",
      status: "RESOLVED",
      message: "What is the cancellation policy for confirmed bookings?",
      adminNotes: "Shared cancellation policy page and terms.",
      createdDaysAgo: 70,
      updatedDaysAgo: 69,
      userId: demoUsers[2].id,
    },
  ];

  for (let index = 0; index < enquirySpecs.length; index += 1) {
    const spec = enquirySpecs[index];
    const createdAt = daysAgo(spec.createdDaysAgo);
    const updatedAt = daysAgo(spec.updatedDaysAgo ?? spec.createdDaysAgo);
    await prisma.enquiry.create({
      data: {
        id: fixedUuid(DEMO_ENQUIRY_SERIES, index + 1),
        ref: spec.ref,
        name: spec.name,
        email: spec.email,
        phone: spec.phone ?? null,
        message: spec.message,
        tripId: spec.tripId ?? null,
        userId: spec.userId ?? null,
        source: spec.source,
        status: spec.status,
        adminNotes: spec.adminNotes ?? null,
        createdAt,
        updatedAt,
      },
    });
  }

  // ---- Newsletter subscribers ------------------------------------------
  for (let index = 0; index < demoNewsletterEmails.length; index += 1) {
    await prisma.newsletterSubscriber.create({
      data: {
        email: demoNewsletterEmails[index],
        createdAt: daysAgo([0.2, 2, 5, 20, 60][index]),
      },
    });
  }

  // ---- Wishlist items for demo clients ---------------------------------
  const wishlistPairs = [
    [demoUsers[0].id, tripCycle[0].id],
    [demoUsers[0].id, tripCycle[1].id],
    [demoUsers[1].id, tripCycle[1].id],
  ];
  for (const [userId, tripId] of wishlistPairs) {
    await prisma.wishlistItem.upsert({
      where: { userId_tripId: { userId, tripId } },
      update: {},
      create: { userId, tripId },
    });
  }

  // ---- Audit activity --------------------------------------------------
  const auditSpecs = [
    { action: "booking.cancel", entity: "booking", entityId: createdBookings[16].id, daysAgo: 5 },
    { action: "booking.cancel", entity: "booking", entityId: createdBookings[3].id, daysAgo: 33 },
    { action: "booking.create", entity: "booking", entityId: createdBookings[14].id, daysAgo: 0.05 },
    { action: "booking.create", entity: "booking", entityId: createdBookings[10].id, daysAgo: 2.5 },
    { action: "booking.confirm", entity: "booking", entityId: createdBookings[6].id, daysAgo: 17 },
    { action: "booking.complete", entity: "booking", entityId: createdBookings[0].id, daysAgo: 90 },
    { action: "payment.record", entity: "payment", entityId: createdPaymentIds[0] ?? createdBookings[0].id, daysAgo: 118 },
    { action: "payment.refund", entity: "payment", entityId: createdPaymentIds[4] ?? createdBookings[3].id, daysAgo: 33 },
    { action: "review.approve", entity: "review", entityId: createdReviewIds[0] ?? createdBookings[0].id, daysAgo: 89 },
    { action: "trip.update", entity: "trip", entityId: tripCycle[0].id, daysAgo: 15 },
    { action: "departure.create", entity: "departure", entityId: depLow.id, daysAgo: 20 },
    { action: "country.update", entity: "country", entityId: tripCycle[0].countryId, daysAgo: 10 },
  ];
  for (let index = 0; index < auditSpecs.length; index += 1) {
    const spec = auditSpecs[index];
    await prisma.auditLog.create({
      data: {
        id: fixedUuid(DEMO_AUDIT_SERIES, index + 1),
        actorId: admin.id,
        action: spec.action,
        entity: spec.entity,
        entityId: spec.entityId,
        meta: { seeded: true },
        createdAt: daysAgo(spec.daysAgo),
      },
    });
  }

  // ---- Recompute trip rating snapshots from approved reviews -----------
  const allTrips = await prisma.trip.findMany({ select: { id: true } });
  for (const trip of allTrips) {
    const aggregate = await prisma.review.aggregate({
      where: { tripId: trip.id, status: "APPROVED" },
      _avg: { rating: true },
      _count: { _all: true },
    });
    await prisma.trip.update({
      where: { id: trip.id },
      data: {
        ratingAvg: aggregate._avg.rating ?? 0,
        reviewCount: aggregate._count._all,
      },
    });
  }

  console.log("\n✓ Demo dashboard data seeded");
  console.log(`  Admin actor: ${admin.fullName ?? admin.email ?? admin.id}`);
  console.log(`  Departures: ${departureIds.length}`);
  console.log(`  Bookings: ${createdBookings.length}`);
  console.log(`  Payments: ${createdPaymentIds.length}`);
  console.log(`  Reviews: ${createdReviewIds.length}`);
  console.log(`  Enquiries: ${enquirySpecs.length}`);
  console.log(`  Newsletter subscribers: ${demoNewsletterEmails.length}`);
  console.log(`  Audit logs: ${auditSpecs.length}`);
  console.log("\nDemo client logins (password for all: DemoPass123!):");
  for (const user of demoUsers) {
    console.log(`  ${user.email} — ${user.fullName}`);
  }
  console.log("\nOpen /admin (last 30 days, INR and JPY views) to see populated cards, charts and queues.\n");
}

main()
  .catch((error) => {
    console.error(`\n✖ ${error instanceof Error ? error.message : String(error)}\n`);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
