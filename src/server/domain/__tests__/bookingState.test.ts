import { describe, expect, it } from "vitest";
import { allowedNext, canTransition } from "@/server/domain/bookingState";
import { canViewBooking } from "@/server/domain/bookingAccess";
import { normalizePhone } from "@/lib/booking/phone";

describe("booking state machine", () => {
  it("allows only the documented transitions", () => {
    expect(canTransition("PENDING", "CONFIRMED")).toBe(true);
    expect(canTransition("PENDING", "CANCELLED")).toBe(true);
    expect(canTransition("CONFIRMED", "COMPLETED")).toBe(true);
    expect(canTransition("CONFIRMED", "CANCELLED")).toBe(true);
  });

  it("rejects invalid transitions", () => {
    expect(canTransition("PENDING", "COMPLETED")).toBe(false);
    expect(canTransition("CANCELLED", "CONFIRMED")).toBe(false);
    expect(canTransition("CANCELLED", "PENDING")).toBe(false);
    expect(canTransition("COMPLETED", "CANCELLED")).toBe(false);
    expect(canTransition("PENDING", "PENDING")).toBe(false);
  });

  it("only completes on or after the departure date when a date is supplied", () => {
    const departureDate = "2027-03-10T00:00:00.000Z";
    expect(
      canTransition("CONFIRMED", "COMPLETED", {
        departureDate,
        now: new Date("2027-03-09T23:00:00.000Z"),
      })
    ).toBe(false);
    expect(
      canTransition("CONFIRMED", "COMPLETED", {
        departureDate,
        now: new Date("2027-03-10T00:00:00.000Z"),
      })
    ).toBe(true);
    expect(
      canTransition("CONFIRMED", "COMPLETED", { departureDate: null })
    ).toBe(false);
  });

  it("lists allowed next statuses", () => {
    expect(allowedNext("PENDING")).toEqual(["CONFIRMED", "CANCELLED"]);
    expect(allowedNext("CONFIRMED")).toEqual(["COMPLETED", "CANCELLED"]);
    expect(allowedNext("COMPLETED")).toEqual([]);
    expect(allowedNext("CANCELLED")).toEqual([]);
  });
});

describe("booking access", () => {
  it("allows owner and admin only", () => {
    expect(canViewBooking("u1", { id: "u1", role: "user" })).toBe(true);
    expect(canViewBooking("u1", { id: "u2", role: "user" })).toBe(false);
    expect(canViewBooking("u1", { id: "admin1", role: "admin" })).toBe(true);
    expect(canViewBooking("u1", null)).toBe(false);
  });
});

describe("phone normalization", () => {
  it("normalizes India formats", () => {
    expect(normalizePhone("98765 43210")).toEqual({
      ok: true,
      phone: "+919876543210",
      region: "IN",
    });
    expect(normalizePhone("+91 98765-43210")).toEqual({
      ok: true,
      phone: "+919876543210",
      region: "IN",
    });
    expect(normalizePhone("09876543210")).toEqual({
      ok: true,
      phone: "+919876543210",
      region: "IN",
    });
  });

  it("normalizes Japan formats", () => {
    expect(normalizePhone("090-1234-5678")).toEqual({
      ok: true,
      phone: "+819012345678",
      region: "JP",
    });
    expect(normalizePhone("+81 90 1234 5678")).toEqual({
      ok: true,
      phone: "+819012345678",
      region: "JP",
    });
    expect(normalizePhone("03-1234-5678")).toEqual({
      ok: true,
      phone: "+81312345678",
      region: "JP",
    });
  });

  it("rejects invalid phone numbers", () => {
    expect(normalizePhone("")).toEqual({ ok: false });
    expect(normalizePhone("12345")).toEqual({ ok: false });
    expect(normalizePhone("+1 555 123 4567")).toEqual({ ok: false });
  });
});
