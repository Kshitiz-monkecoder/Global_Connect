import { afterEach, describe, expect, it } from "vitest";
import { resolveDatasourceUrl } from "../prisma";

const poolerUrl =
  "postgresql://postgres.ref:secret@aws-0-ap-south-1.pooler.supabase.com:6543/postgres?pgbouncer=true";

describe("resolveDatasourceUrl", () => {
  const originalLimit = process.env.PRISMA_CONNECTION_LIMIT;
  const originalTimeout = process.env.PRISMA_POOL_TIMEOUT;

  afterEach(() => {
    if (originalLimit === undefined) delete process.env.PRISMA_CONNECTION_LIMIT;
    else process.env.PRISMA_CONNECTION_LIMIT = originalLimit;
    if (originalTimeout === undefined) delete process.env.PRISMA_POOL_TIMEOUT;
    else process.env.PRISMA_POOL_TIMEOUT = originalTimeout;
  });

  it("adds serverless-safe pool settings for Supabase transaction pooler", () => {
    const resolved = new URL(resolveDatasourceUrl(poolerUrl)!);
    expect(resolved.searchParams.get("pgbouncer")).toBe("true");
    expect(resolved.searchParams.get("connection_limit")).toBe("5");
    expect(resolved.searchParams.get("pool_timeout")).toBe("30");
  });

  it("raises an existing connection_limit=1 to the configured default", () => {
    const resolved = new URL(
      resolveDatasourceUrl(`${poolerUrl}&connection_limit=1`)!
    );
    expect(resolved.searchParams.get("connection_limit")).toBe("5");
  });

  it("honours explicit env overrides and keeps direct URLs unchanged", () => {
    process.env.PRISMA_CONNECTION_LIMIT = "7";
    process.env.PRISMA_POOL_TIMEOUT = "45";
    const resolved = new URL(resolveDatasourceUrl(poolerUrl)!);
    expect(resolved.searchParams.get("connection_limit")).toBe("7");
    expect(resolved.searchParams.get("pool_timeout")).toBe("45");

    const direct =
      "postgresql://postgres.ref:secret@db.ref.supabase.co:5432/postgres";
    expect(resolveDatasourceUrl(direct)).toBe(direct);
  });
});
