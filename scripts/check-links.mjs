const base = (process.env.CHECK_BASE_URL ?? "http://localhost:3000").replace(
  /\/$/,
  ""
);

const SKIP_PREFIXES = [
  "/admin",
  "/account",
  "/bookings",
  "/api",
  "/login",
  "/signup",
  "/forgot-password",
  "/reset-password",
];

function shouldSkip(pathname) {
  if (SKIP_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`))) {
    return true;
  }
  return /^\/tours\/[^/]+\/book$/.test(pathname);
}

async function fetchWithTimeout(url, options = {}) {
  return fetch(url, { redirect: "manual", ...options, signal: AbortSignal.timeout(15000) });
}

const sitemapRes = await fetchWithTimeout(`${base}/sitemap.xml`);
if (!sitemapRes.ok) {
  console.error(`FAIL sitemap.xml returned ${sitemapRes.status}`);
  process.exit(1);
}
const sitemapXml = await sitemapRes.text();
const locs = [...sitemapXml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
if (locs.length === 0) {
  console.error("FAIL sitemap.xml has no URLs");
  process.exit(1);
}

const queue = [];
for (const loc of locs) {
  const url = new URL(loc, base);
  queue.push(`${url.pathname}${url.search}`);
}

const seen = new Set();
const failures = [];
let checked = 0;

while (queue.length > 0) {
  const pathname = queue.shift();
  if (seen.has(pathname)) continue;
  seen.add(pathname);

  const res = await fetchWithTimeout(`${base}${pathname}`);
  checked += 1;
  if (res.status !== 200) {
    failures.push(`${pathname} -> ${res.status}`);
    continue;
  }

  const type = res.headers.get("content-type") ?? "";
  if (!type.includes("text/html")) continue;
  const html = await res.text();
  for (const match of html.matchAll(/href="(\/[^"#?]*)(?:\?[^"#]*)?"/g)) {
    const target = match[1];
    if (!target || shouldSkip(target)) continue;
    const clean = target.split("#")[0];
    if (!clean || seen.has(clean)) continue;
    queue.push(clean);
  }
}

for (const failure of failures) {
  console.error(`FAIL ${failure}`);
}
console.log(`${checked - failures.length}/${checked} links returned 200`);
if (failures.length > 0) process.exitCode = 1;
