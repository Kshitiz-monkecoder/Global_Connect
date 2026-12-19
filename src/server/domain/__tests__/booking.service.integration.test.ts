import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { getPrisma } from "@/lib/prisma";
import { messages } from "@/lib/messages";
import { calculateTotal, parsePriceOverrides } from "@/server/domain/pricing";
import {
  createBookingRequest,
  type BookingTravellerInput,
  type CreateBookingRequestInput,
} from "@/server/services/bookings";

const TEST_DATABASE_URL = process.env.TEST_DATABASE_URL;
const suite = TEST_DATABASE_URL ? describe : describe.skip;

const TRIP_SLUG = "kerala-backwaters-bliss";
let dayOffset = 0;

function nextDate(): Date {
  const date = new Date(Date.UTC(2030, 0, 1 + dayOffset));
  dayOffset += 1;
  return date;
}

function travellers(adults: number, children: number): BookingTravellerInput[] {
  return [
    ...Array.from({ length: adults }, (_, index) => ({
      fullName: `Adult Traveller ${index + 1}`,
      age: 32,
      passportNumber: "",
      nationality: "India",
    })),
    ...Array.from({ length: children }, (_, index) => ({
      fullName: `Child Traveller ${index + 1}`,
      age: 8,
      passportNumber: "",
      nationality: "India",
    })),
  ];
}

async function createProfile(label: string) {
  const id = randomUUID();
  const email = `${label}-${id.slice(0, 8)}@test.local`;
  await getPrisma().$executeRaw`
    insert into auth.users (id, email)
    values (${id}::uuid, ${email})
  `;
  const profile = await getPrisma().profile.upsert({
    where: { id },
    update: {},
    create: {
      id,
      email,
      fullName: `Test ${label}`,
      role: "user",
    },
  });
  return profile;
}

async function createDeparture(
  seatsTotal: number,
  overrides: Record<string, number> | null = null
) {
  const trip = await getPrisma().trip.findUniqueOrThrow({
    where: { slug: TRIP_SLUG },
    include: { prices: true },
  });
  const departure = await getPrisma().departure.create({
    data: {
      tripId: trip.id,
      startDate: nextDate(),
      seatsTotal,
      seatsBooked: 0,
      priceOverrides: overrides ?? undefined,
      status: "OPEN",
    },
  });
  return { trip, departure };
}

function baseInput(
  userId: string,
  userEmail: string,
  departureId: string,
  overrides: Partial<CreateBookingRequestInput> = {}
): CreateBookingRequestInput {
  return {
    userId,
    userEmail,
    slug: TRIP_SLUG,
    departureId,
    adults: 2,
    children: 0,
    currency: "INR",
    contactName: "Test Contact",
    contactPhone: "+91 98765 43210",
    travellers: travellers(2, 0),
    specialRequests: null,
    idempotencyKey: randomUUID(),
    ...overrides,
  };
}

suite("booking service integration", () => {
  beforeAll(() => {
    process.env.DATABASE_URL = TEST_DATABASE_URL;
  });

  afterAll(async () => {
    try {
      await getPrisma().$disconnect();
    } catch {
      // ignore disconnect issues
    }
  });

  it("never oversells when two bookings race for the last two seats", async () => {
    const { departure } = await createDeparture(2);
    const [userA, userB] = await Promise.all([
      createProfile("race-a"),
      createProfile("race-b"),
    ]);

    const [a, b] = await Promise.all([
      createBookingRequest(
        baseInput(userA.id, userA.email ?? "", departure.id)
      ),
      createBookingRequest(
        baseInput(userB.id, userB.email ?? "", departure.id)
      ),
    ]);

    const successes = [a, b].filter((result) => result.ok);
    const failures = [a, b].filter((result) => !result.ok);
    expect(successes).toHaveLength(1);
    expect(failures).toHaveLength(1);
    const failure = failures[0];
    if (!failure.ok) {
      expect(failure.error).toBe(messages.booking.failure());
      expect(failure.fieldErrors?.seats).toMatch(/Sold out|Only \d+ seats left/);
    }

    const freshDeparture = await getPrisma().departure.findUniqueOrThrow({
      where: { id: departure.id },
    });
    expect(freshDeparture.seatsBooked).toBe(2);
    expect(freshDeparture.seatsBooked).toBeLessThanOrEqual(
      freshDeparture.seatsTotal
    );

    const bookings = await getPrisma().booking.count({
      where: { departureId: departure.id },
    });
    expect(bookings).toBe(1);
  });

  it("stores the server-recomputed total and currency, ignoring extra payload fields", async () => {
    const overrides = { INR: 10000, JPY: 20000 };
    const { trip, departure } = await createDeparture(10, overrides);
    const user = await createProfile("tamper");

    const input = baseInput(user.id, user.email ?? "", departure.id, {
      currency: "JPY",
      adults: 2,
      children: 1,
      travellers: travellers(2, 1),
    });
    const tampered = {
      ...input,
      totalAmount: 1,
      pricePerAdult: 1,
      pricePerChild: 0,
    };

    const result = await createBookingRequest(tampered);
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    const expected = calculateTotal({
      adults: 2,
      children: 1,
      trip: { prices: trip.prices },
      departure: { priceOverrides: parsePriceOverrides(overrides) },
      currency: "JPY",
    });

    const stored = await getPrisma().booking.findUniqueOrThrow({
      where: { ref: result.data.ref },
    });
    expect(stored.currency).toBe("JPY");
    expect(stored.pricePerAdult).toBe(expected.adultPrice);
    expect(stored.pricePerChild).toBe(expected.childPrice);
    expect(stored.totalAmount).toBe(expected.total);
    expect(stored.totalAmount).not.toBe(1);

    const freshDeparture = await getPrisma().departure.findUniqueOrThrow({
      where: { id: departure.id },
    });
    expect(freshDeparture.seatsBooked).toBe(3);
  });

  it("stores INR separately for an INR booking", async () => {
    const overrides = { INR: 10000, JPY: 20000 };
    const { trip, departure } = await createDeparture(10, overrides);
    const user = await createProfile("inr");

    const input = baseInput(user.id, user.email ?? "", departure.id, {
      currency: "INR",
      adults: 1,
      children: 1,
      travellers: travellers(1, 1),
    });
    const result = await createBookingRequest(input);
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    const expected = calculateTotal({
      adults: 1,
      children: 1,
      trip: { prices: trip.prices },
      departure: { priceOverrides: parsePriceOverrides(overrides) },
      currency: "INR",
    });

    const stored = await getPrisma().booking.findUniqueOrThrow({
      where: { ref: result.data.ref },
    });
    expect(stored.currency).toBe("INR");
    expect(stored.pricePerAdult).toBe(expected.adultPrice);
    expect(stored.pricePerChild).toBe(expected.childPrice);
    expect(stored.totalAmount).toBe(expected.total);
  });

  it("returns the same booking for repeated and concurrent idempotency keys", async () => {
    const { departure } = await createDeparture(5);
    const user = await createProfile("idem");
    const key = randomUUID();

    const first = await createBookingRequest(
      baseInput(user.id, user.email ?? "", departure.id, {
        idempotencyKey: key,
      })
    );
    const second = await createBookingRequest(
      baseInput(user.id, user.email ?? "", departure.id, {
        idempotencyKey: key,
      })
    );
    expect(first.ok).toBe(true);
    expect(second.ok).toBe(true);
    if (first.ok && second.ok) {
      expect(second.data.ref).toBe(first.data.ref);
    }

    const countAfterSequential = await getPrisma().booking.count({
      where: { departureId: departure.id },
    });
    expect(countAfterSequential).toBe(1);

    const { departure: concurrentDeparture } = await createDeparture(5);
    const concurrentKey = randomUUID();
    const concurrentUser = await createProfile("idem-concurrent");
    const [c1, c2] = await Promise.all([
      createBookingRequest(
        baseInput(concurrentUser.id, concurrentUser.email ?? "", concurrentDeparture.id, {
          idempotencyKey: concurrentKey,
        })
      ),
      createBookingRequest(
        baseInput(concurrentUser.id, concurrentUser.email ?? "", concurrentDeparture.id, {
          idempotencyKey: concurrentKey,
        })
      ),
    ]);

    expect(c1.ok).toBe(true);
    expect(c2.ok).toBe(true);
    if (c1.ok && c2.ok) {
      expect(c2.data.ref).toBe(c1.data.ref);
    }

    const concurrentBookings = await getPrisma().booking.count({
      where: { departureId: concurrentDeparture.id },
    });
    expect(concurrentBookings).toBe(1);

    const freshDeparture = await getPrisma().departure.findUniqueOrThrow({
      where: { id: concurrentDeparture.id },
    });
    expect(freshDeparture.seatsBooked).toBe(2);
  });

  it("rate-limits pending bookings to 5 per user per hour", async () => {
    const { departure } = await createDeparture(20);
    const user = await createProfile("rate");

    const results = [];
    for (let i = 0; i < 5; i += 1) {
      results.push(
        await createBookingRequest(
          baseInput(user.id, user.email ?? "", departure.id, {
            adults: 1,
            children: 0,
            travellers: travellers(1, 0),
            idempotencyKey: randomUUID(),
          })
        )
      );
    }
    expect(results.every((result) => result.ok)).toBe(true);

    const sixth = await createBookingRequest(
      baseInput(user.id, user.email ?? "", departure.id, {
        adults: 1,
        children: 0,
        travellers: travellers(1, 0),
        idempotencyKey: randomUUID(),
      })
    );
    expect(sixth.ok).toBe(false);
    if (!sixth.ok) {
      expect(sixth.error).toBe(messages.booking.rateLimited());
    }

    const freshDeparture = await getPrisma().departure.findUniqueOrThrow({
      where: { id: departure.id },
    });
    expect(freshDeparture.seatsBooked).toBe(5);
  });
});
