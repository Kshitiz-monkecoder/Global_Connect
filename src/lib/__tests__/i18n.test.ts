import { describe, expect, it } from "vitest";
import { localeSwitchPath, localizedPath, parseLocalePath } from "../i18n/config";
import en from "@/messages/en.json";
import ja from "@/messages/ja.json";
import { renderEmailTemplate } from "../email/templates";

describe("i18n routing", () => {
  it("parses and localizes Japanese paths", () => {
    expect(parseLocalePath("/ja")).toEqual({
      locale: "ja",
      pathname: "/",
      hasLocalePrefix: true,
    });
    expect(parseLocalePath("/ja/tours/kerala").pathname).toBe("/tours/kerala");
    expect(parseLocalePath("/tours").locale).toBe("en");
    expect(localizedPath("ja", "/tours")).toBe("/ja/tours");
    expect(localizedPath("en", "/ja/tours")).toBe("/tours");
  });

  it("keeps the current page and query when switching language", () => {
    expect(localeSwitchPath("/ja/tours", "en", "page=2")).toBe("/tours?page=2");
    expect(localeSwitchPath("/tours", "ja", "q=india")).toBe(
      "/ja/tours?q=india"
    );
  });

  it("has matching top-level keys in English and Japanese dictionaries", () => {
    expect(Object.keys(ja).sort()).toEqual(Object.keys(en).sort());
    expect(ja.nav.home).toBeTruthy();
    expect(ja.trip.bookNow).toBeTruthy();
  });

  it("renders Japanese email templates", () => {
    const rendered = renderEmailTemplate("booking_confirmed", {
      locale: "ja",
      bookingRef: "GC-1",
      contactName: "山田太郎",
      tripTitle: "ケーララ",
      departureDate: "2027-02-10T00:00:00.000Z",
      adults: 2,
      children: 0,
      totalAmount: 50000,
      currency: "INR",
    });
    expect(rendered?.subject).toContain("予約が確定");
    expect(rendered?.html).toContain("山田太郎");
  });
});
