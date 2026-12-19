// One-off seed: create (or promote) an admin account.
//
//   npm run db:seed
//
// Requires in .env.local:
//   NEXT_PUBLIC_SUPABASE_URL, DATABASE_URL,
//   SUPABASE_SERVICE_ROLE_KEY   (Project Settings -> API; SERVER ONLY),
//   SEED_ADMIN_EMAIL, SEED_ADMIN_PASSWORD, SEED_ADMIN_NAME (optional)
//
// The password is sent to the Supabase Admin API and hashed (bcrypt) by Auth —
// it is never stored in plaintext and never written to the profiles table.

import { createClient } from "@supabase/supabase-js";
import { PrismaClient } from "@prisma/client";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const email = process.env.SEED_ADMIN_EMAIL;
const password = process.env.SEED_ADMIN_PASSWORD;
const fullName = process.env.SEED_ADMIN_NAME ?? "Admin";

function fail(message) {
  console.error(`\n✖ ${message}\n`);
  process.exit(1);
}

if (!url) fail("Missing NEXT_PUBLIC_SUPABASE_URL");
if (!serviceRoleKey) fail("Missing SUPABASE_SERVICE_ROLE_KEY");
if (!email) fail("Missing SEED_ADMIN_EMAIL");
if (!password) fail("Missing SEED_ADMIN_PASSWORD");

const supabase = createClient(url, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});
const prisma = new PrismaClient();

async function findUserByEmail(address) {
  const { data, error } = await supabase.auth.admin.listUsers({
    page: 1,
    perPage: 1000,
  });
  if (error) fail(error.message);
  return data.users.find(
    (user) => user.email?.toLowerCase() === address.toLowerCase()
  );
}

let user = await findUserByEmail(email);

if (!user) {
  const { data, error } = await supabase.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: fullName },
  });
  if (error) fail(error.message);
  user = data.user;
  console.log(`Created account for ${email}`);
} else {
  console.log(`Account ${email} already exists — promoting to admin`);
}

await prisma.profile.upsert({
  where: { id: user.id },
  update: { role: "admin", isActive: true },
  create: {
    id: user.id,
    email: user.email ?? email,
    fullName,
    role: "admin",
    isActive: true,
    provider: "email",
  },
});

console.log(`\n✓ ${email} is now an admin. Log in and open /admin\n`);
await prisma.$disconnect();
