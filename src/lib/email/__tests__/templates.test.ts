import { describe, expect, it } from "vitest";
import {
  EMAIL_TEMPLATE_IDS,
  renderEmailTemplate,
} from "../templates";

const bookingPayload = {
  bookingRef: "GC-ABC123",
  contactName: "Asha <script>alert(1)</script>",
  tripTitle: "Japan & India",
  departureDate: "2027-01-15T00:00:00.000Z",
  adults: 2,
  children: 1,
  totalAmount: 150000,
  currency: "INR" as const,
};

describe("email templates", () => {
  it("renders every configured template with subject/html/text", () => {
    const payloads: Record<string, unknown> = {
      booking_received: bookingPayload,
      booking_confirmed: bookingPayload,
      booking_cancelled: bookingPayload,
      payment_recorded: {
        bookingRef: "GC-ABC123",
        contactName: "Asha",
        tripTitle: "Japan & India",
        amount: 50000,
        currency: "INR",
        methodLabel: "UPI",
      },
      enquiry_received: {
        reference: "ENQ-1",
        name: "Asha",
        email: "asha@example.com",
        phone: "",
        source: "CONTACT",
        message: "Hello <b>team</b>",
      },
      review_approved: {
        contactName: "Asha",
        tripTitle: "Japan & India",
        rating: 5,
        reviewTitle: "Wonderful",
      },
    };

    for (const id of EMAIL_TEMPLATE_IDS) {
      const rendered = renderEmailTemplate(id, payloads[id]);
      expect(rendered).not.toBeNull();
      expect(rendered?.subject.length).toBeGreaterThan(3);
      expect(rendered?.html).toContain("MGR GLOBAL CONNECT");
      expect(rendered?.text.length).toBeGreaterThan(10);
    }
  });

  it("escapes HTML and never includes passport data", () => {
    const rendered = renderEmailTemplate("booking_received", {
      ...bookingPayload,
      passportNumber: "P1234567",
    });
    expect(rendered?.html).not.toContain("<script>");
    expect(rendered?.html).toContain("&lt;script&gt;");
    expect(rendered?.html).not.toContain("P1234567");
    expect(rendered?.html.toLowerCase()).not.toContain("passport");
    expect(rendered?.text.toLowerCase()).not.toContain("passport");
  });

  it("returns null for unknown templates", () => {
    expect(renderEmailTemplate("nope", {})).toBeNull();
  });
});
