import { describe, expect, it } from "vitest";
import {
  adminBookingListSchema,
  bookingStatusActionSchema,
  buildAdminBookingWhere,
  createAdminBookingSchema,
  moveBookingDepartureSchema,
  parseAdminBookingListParams,
} from "../bookings";

describe("booking list params and where", () => {
  it("parses defaults and invalid values safely", () => {
    const params = parseAdminBookingListParams({
      q: "GC-ABC",
      status: "BOGUS",
      page: "0",
      sort: "nope",
      currency: "USD",
    });
    expect(params.q).toBe("GC-ABC");
    expect(params.status).toBe("");
    expect(params.page).toBe(1);
    expect(params.sort).toBe("created");
    expect(params.currency).toBe("");
  });

  it("builds filters for status, payment, currency, country, trip, departure and date ranges", () => {
    const where = buildAdminBookingWhere({
      q: "rohan",
      status: "CONFIRMED",
      paymentStatus: "PAID",
      currency: "INR",
      country: "japan",
      trip: "trip-1",
      travelFrom: "2030-01-01",
      travelTo: "2030-01-31",
      createdFrom: "2029-12-01",
      createdTo: "2029-12-31",
      departure: "dep-1",
    });
    expect(where.status).toBe("CONFIRMED");
    expect(where.paymentStatus).toBe("PAID");
    expect(where.currency).toBe("INR");
    expect(where.departureId).toBe("dep-1");
    expect(where.trip).toMatchObject({
      id: "trip-1",
      country: { slug: "japan" },
    });
    expect(where.departure).toMatchObject({
      startDate: {
        gte: new Date("2030-01-01T00:00:00.000Z"),
        lt: new Date("2030-02-01T00:00:00.000Z"),
      },
    });
    expect(where.createdAt).toMatchObject({
      gte: new Date("2029-12-01T00:00:00.000Z"),
      lt: new Date("2030-01-01T00:00:00.000Z"),
    });
    expect(where.OR).toHaveLength(4);
  });

  it("rejects invalid date strings in list params", () => {
    const params = adminBookingListSchema.parse({
      q: "",
      status: "",
      paymentStatus: "",
      currency: "",
      country: "",
      trip: "",
      travelFrom: "not-a-date",
      travelTo: "2030-13-40",
      createdFrom: "",
      createdTo: "",
      departure: "",
      sort: "created",
      dir: "desc",
      page: 1,
    });
    expect(params.travelFrom).toBe("");
    expect(params.travelTo).toBe("");
  });
});

describe("booking action schemas", () => {
  it("requires a reason when cancelling", () => {
    const id = "11111111-1111-4111-8111-111111111111";
    expect(
      bookingStatusActionSchema.safeParse({
        bookingId: id,
        action: "cancel",
      }).success
    ).toBe(false);
    expect(
      bookingStatusActionSchema.safeParse({
        bookingId: id,
        action: "cancel",
        reason: "Customer requested",
      }).success
    ).toBe(true);
    expect(
      bookingStatusActionSchema.safeParse({
        bookingId: id,
        action: "confirm",
      }).success
    ).toBe(true);
  });

  it("validates create admin booking travellers, kinds and optional payment", () => {
    const base = {
      clientId: "11111111-1111-4111-8111-111111111111",
      tripId: "22222222-2222-4222-8222-222222222222",
      departureId: "33333333-3333-4333-8333-333333333333",
      adults: 1,
      children: 1,
      currency: "JPY",
      contactName: "Phone Client",
      contactPhone: "+81 90 1234 5678",
      travellers: [
        {
          fullName: "Adult One",
          age: 34,
          passportNumber: "",
          nationality: "India",
        },
        { fullName: "Child One", age: 8, passportNumber: "", nationality: "India" },
      ],
      specialRequests: "",
      markConfirmed: true,
      initialPayment: {
        amount: 50000,
        method: "BANK_TRANSFER",
        reference: "UTR123",
      },
    };
    const parsed = createAdminBookingSchema.safeParse(base);
    expect(parsed.success).toBe(true);

    expect(
      createAdminBookingSchema.safeParse({
        ...base,
        travellers: [
          { fullName: "Adult One", age: 34 },
          { fullName: "Child One", age: 8 },
        ],
        adults: 2,
        children: 0,
      }).success
    ).toBe(false);

    expect(
      createAdminBookingSchema.safeParse({
        ...base,
        initialPayment: { amount: 0, method: "CASH", reference: "" },
      }).success
    ).toBe(false);
  });

  it("validates move departure input", () => {
    expect(
      moveBookingDepartureSchema.parse({
        bookingId: "11111111-1111-4111-8111-111111111111",
        departureId: "22222222-2222-4222-8222-222222222222",
      })
    ).toMatchObject({ reprice: false });
  });
});
