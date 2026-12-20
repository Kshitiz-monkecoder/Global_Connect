import { describe, expect, it } from "vitest";
import {
  enquiryUpdateSchema,
  parseEnquiriesListParams,
  parseNewsletterListParams,
  parseReviewsListParams,
  parseUsersListParams,
  reviewStatusSchema,
  userActiveSchema,
  userRoleSchema,
} from "../management";

const uuid = "11111111-1111-4111-8111-111111111111";

describe("management list params", () => {
  it("parses invalid values safely", () => {
    expect(
      parseUsersListParams({ q: "rohan", role: "manager", status: "x", page: "0" })
    ).toEqual({ q: "rohan", role: "", status: "", page: 1 });
    expect(
      parseEnquiriesListParams({ status: "BOGUS", source: "BOGUS", q: " hi ", page: "2" })
    ).toEqual({ status: "", source: "", q: "hi", page: 2 });
    expect(parseNewsletterListParams({ q: "a@b.com", page: "-1" })).toEqual({
      q: "a@b.com",
      page: 1,
    });
    expect(
      parseReviewsListParams({ status: "HIDDEN", q: "", page: "3" })
    ).toEqual({ status: "HIDDEN", q: "", page: 3 });
  });
});

describe("management action schemas", () => {
  it("validates user role and active payloads", () => {
    expect(userRoleSchema.safeParse({ userId: uuid, role: "admin" }).success).toBe(true);
    expect(userRoleSchema.safeParse({ userId: uuid, role: "manager" }).success).toBe(false);
    expect(userActiveSchema.safeParse({ userId: uuid, isActive: false }).success).toBe(true);
  });

  it("validates enquiry updates and review actions", () => {
    expect(
      enquiryUpdateSchema.safeParse({
        id: uuid,
        status: "IN_PROGRESS",
        adminNotes: "Called customer",
      }).success
    ).toBe(true);
    expect(
      enquiryUpdateSchema.safeParse({ id: uuid, status: "PENDING" }).success
    ).toBe(false);
    expect(
      reviewStatusSchema.safeParse({ id: uuid, action: "approve" }).success
    ).toBe(true);
    expect(
      reviewStatusSchema.safeParse({ id: uuid, action: "delete" }).success
    ).toBe(false);
  });
});
