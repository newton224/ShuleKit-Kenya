/**
 * Database security tests.
 *
 * Boots a real PostgreSQL engine in-process (PGlite), stubs the Supabase-owned
 * pieces (auth.users, auth.uid(), storage schema, API roles), applies OUR migrations
 * and seed, then asserts that Row Level Security, column privileges and integrity
 * triggers behave as designed. Run: npm run test:db
 */
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { pg_trgm } from "@electric-sql/pglite/contrib/pg_trgm";
import { categories, levels, subjects } from "../lib/taxonomy";

const root = join(__dirname, "..", "supabase");
let passed = 0;
const failures: string[] = [];

function check(name: string, ok: boolean, detail = "") {
  if (ok) {
    passed += 1;
    console.log(`  ✓ ${name}`);
  } else {
    failures.push(name);
    console.log(`  ✗ ${name}${detail ? `  -> ${detail}` : ""}`);
  }
}

const db = new PGlite({ extensions: { pg_trgm } });

type Actor = { role: "anon" | "authenticated" | "service_role"; uid?: string };

/** Run SQL as an API role, the way PostgREST does (role switch + JWT subject claim). */
async function as<T = Record<string, unknown>>(actor: Actor, sql: string, params: unknown[] = []): Promise<{ rows: T[]; error?: string }> {
  await db.exec(`set role ${actor.role}; select set_config('request.jwt.claim.sub', '${actor.uid ?? ""}', false);`);
  try {
    const res = await db.query<T>(sql, params);
    return { rows: res.rows };
  } catch (e) {
    return { rows: [], error: e instanceof Error ? e.message : String(e) };
  } finally {
    await db.exec("reset role;");
  }
}

const denied = (r: { error?: string }) => Boolean(r.error && /permission denied|row-level security|violates/i.test(r.error));

async function main() {
  // ---------- Supabase stubs ----------
  await db.exec(`
    create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
    create schema auth; create schema extensions; create schema storage;
    create extension pg_trgm with schema extensions;
    set search_path = public, extensions;
    create table auth.users (id uuid primary key default gen_random_uuid(), email text, raw_user_meta_data jsonb not null default '{}');
    create function auth.uid() returns uuid language sql stable as
      $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    create table storage.buckets (id text primary key, name text, public boolean default false, file_size_limit bigint, allowed_mime_types text[]);
    create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text references storage.buckets(id), name text, owner uuid);
    alter table storage.objects enable row level security;
    grant usage on schema auth, extensions, storage, public to anon, authenticated, service_role;
    grant execute on function auth.uid() to anon, authenticated, service_role;
    -- Supabase grants these by default; our migration must not rely on RLS-less defaults.
    grant all on storage.objects to anon, authenticated, service_role;
    grant select on storage.buckets to anon, authenticated, service_role;
    alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  `);

  // ---------- apply our migrations and seed ----------
  const migrations = readdirSync(join(root, "migrations")).filter((f) => f.endsWith(".sql")).sort();
  for (const file of migrations) {
    await db.exec(readFileSync(join(root, "migrations", file), "utf8"));
  }
  await db.exec(readFileSync(join(root, "seed.sql"), "utf8"));
  await db.exec("grant all on all tables in schema public to service_role; grant all on all sequences in schema public to service_role;");
  console.log(`Applied ${migrations.length} migrations + seed\n`);

  // ---------- fixtures ----------
  const ids = {
    a: "00000000-0000-4000-8000-0000000000a1",
    b: "00000000-0000-4000-8000-0000000000b2",
    admin: "00000000-0000-4000-8000-0000000000ad",
  };
  await db.query(`insert into auth.users (id, email, raw_user_meta_data) values
    ($1, 'a@example.test', '{"full_name":"Teacher A"}'),
    ($2, 'b@example.test', '{"full_name":"Teacher B"}'),
    ($3, 'admin@example.test', '{"full_name":"Admin","role":"admin"}')`, [ids.a, ids.b, ids.admin]);
  await db.exec(`update public.profiles set role = 'admin' where id = '${ids.admin}'`); // promotion happens server-side only

  const one = async (sql: string) => (await db.query<{ id: string }>(sql)).rows[0].id;
  const cat = await one(`select id from public.categories where slug = 'lesson-plans'`);
  const grade = await one(`select id from public.grades where slug = 'grade-3'`);
  const subject = await one(`select id from public.subjects where slug = 'environmental-activities'`);

  const mkResource = (slug: string, status: string, storagePath: string | null, price = 50) =>
    db.query<{ id: string }>(
      `insert into public.resources (title, slug, description, category_id, grade_id, subject_id, price, status, storage_path)
       values ($1, $2, 'A description that is long enough.', $3, $4, $5, $6, $7, $8) returning id`,
      [`Resource ${slug}`, slug, cat, grade, subject, price, status, storagePath],
    );
  const r1 = (await mkResource("published-one", "published", "files/r1.pdf")).rows[0].id;
  const r2 = (await mkResource("draft-one", "draft", null)).rows[0].id;

  const anon: Actor = { role: "anon" };
  const A: Actor = { role: "authenticated", uid: ids.a };
  const B: Actor = { role: "authenticated", uid: ids.b };
  const ADMIN: Actor = { role: "authenticated", uid: ids.admin };
  const SERVICE: Actor = { role: "service_role" };

  // ---------- seed ----------
  console.log("Seed data");
  const counts = (await db.query<{ l: number; g: number; c: number; s: number }>(
    `select (select count(*) from public.levels)::int l, (select count(*) from public.grades)::int g,
            (select count(*) from public.categories)::int c, (select count(*) from public.subjects)::int s`,
  )).rows[0];
  check("levels match lib/taxonomy.ts", counts.l === levels.length, `${counts.l} vs ${levels.length}`);
  check("grades match lib/taxonomy.ts", counts.g === levels.reduce((n, l) => n + l.grades.length, 0));
  check("resource types match lib/taxonomy.ts", counts.c === categories.length);
  check("subjects match lib/taxonomy.ts", counts.s === subjects.length);
  const noData = (await db.query<{ n: number }>(`select (select count(*) from public.reviews)::int + (select count(*) from public.orders)::int n`)).rows[0].n;
  check("seed contains no reviews or orders (no fake data)", noData === 0);

  // ---------- profiles & privilege escalation ----------
  console.log("\nProfiles and role protection");
  const roles = (await db.query<{ id: string; role: string }>(`select id, role from public.profiles order by email`)).rows;
  check("a profile is created for every new auth user", roles.length === 3);
  check("signup metadata can NOT make someone an admin", roles.find((r) => r.id !== ids.admin && r.role === "admin") === undefined);
  const upd = await as(A, `update public.profiles set full_name = 'Teacher A Updated' where id = $1 returning id`, [ids.a]);
  check("user can edit own name", upd.rows.length === 1 && !upd.error, upd.error);
  const esc = await as(A, `update public.profiles set role = 'admin' where id = $1`, [ids.a]);
  check("user CANNOT promote themselves to admin", denied(esc), esc.error ?? "no error");
  const esc2 = await as(A, `update public.profiles set status = 'active', email = 'x@y.z' where id = $1`, [ids.a]);
  check("user CANNOT change status or email", denied(esc2), esc2.error ?? "no error");
  const other = await as(A, `update public.profiles set full_name = 'hacked' where id = $1 returning id`, [ids.b]);
  check("user CANNOT edit another user's profile", other.rows.length === 0);
  const seeProfiles = await as(A, `select id from public.profiles`);
  check("user sees only their own profile", seeProfiles.rows.length === 1 && seeProfiles.rows[0].id === ids.a);
  const adminProfiles = await as(ADMIN, `select id from public.profiles`);
  check("admin can read all profiles", adminProfiles.rows.length === 3);
  const adminRole = await as(ADMIN, `update public.profiles set role = 'admin' where id = $1`, [ids.b]);
  check("role changes are blocked even for admin via the API (server/service role only)", denied(adminRole), adminRole.error ?? "no error");
  const anonProfiles = await as(anon, `select id from public.profiles`);
  check("anonymous users cannot read profiles", denied(anonProfiles));

  // ---------- catalogue ----------
  console.log("\nCatalogue visibility");
  const pub = await as(anon, `select id, title from public.resources`);
  check("anon sees only published resources", pub.rows.length === 1 && pub.rows[0].id === r1, `${pub.rows.length} rows`);
  const leak = await as(anon, `select storage_path from public.resources`);
  check("anon CANNOT read storage_path of paid files", denied(leak), leak.error ?? "no error");
  const leak2 = await as(A, `select storage_path from public.resources`);
  check("logged-in users CANNOT read storage_path", denied(leak2));
  const leak3 = await as(ADMIN, `select storage_path from public.resources`);
  check("even admin session cannot read storage_path via API (signed URLs come from the server)", denied(leak3));
  const star = await as(anon, `select * from public.resources`);
  check("select * on resources is refused (no accidental leakage)", denied(star));
  const adminSeesDraft = await as(ADMIN, `select id from public.resources where status = 'draft'`);
  check("admin can see drafts", adminSeesDraft.rows.length === 1);
  const userSeesDraft = await as(A, `select id from public.resources where status = 'draft'`);
  check("customers cannot see drafts", userSeesDraft.rows.length === 0);
  const taxonomy = await as(anon, `select count(*)::int n from public.categories`);
  check("anon can read taxonomy", taxonomy.rows[0] && (taxonomy.rows[0] as { n: number }).n === categories.length);
  const search = (await db.query<{ search_text: string }>(`select search_text from public.resources where id = $1`, [r1])).rows[0].search_text;
  check("search_text includes grade, level, subject and type", ["grade 3", "lower-primary", "environmental activities", "lesson plans"].every((t) => search.includes(t)), search);
  const pubAt = (await db.query<{ published_at: string | null }>(`select published_at from public.resources where id = $1`, [r1])).rows[0].published_at;
  check("published_at is set automatically on publish", pubAt !== null);

  // ---------- resource writes ----------
  console.log("\nResource management");
  const userInsert = await as(A, `insert into public.resources (title, slug, description, category_id, grade_id, price) values ('Hack', 'hack-res', 'long enough description', $1, $2, 0)`, [cat, grade]);
  check("customers CANNOT create resources", denied(userInsert), userInsert.error ?? "no error");
  const userPrice = await as(A, `update public.resources set price = 0 where id = $1`, [r1]);
  check("customers CANNOT change prices", denied(userPrice) || (userPrice.rows.length === 0 && !userPrice.error));
  const priceNow = (await db.query<{ price: number }>(`select price from public.resources where id = $1`, [r1])).rows[0].price;
  check("price unchanged after attempted tampering", priceNow === 50);
  const adminInsert = await as(ADMIN, `insert into public.resources (title, slug, description, category_id, grade_id, price) values ('Admin made', 'admin-made', 'long enough description', $1, $2, 100) returning id`, [cat, grade]);
  check("admin CAN create resources", adminInsert.rows.length === 1, adminInsert.error);
  const noFile = await mkResource("no-file", "published", null).then(() => "allowed").catch(() => "blocked");
  check("cannot publish a resource without a file", noFile === "blocked");
  const badSlug = await db.query(`insert into public.resources (title, slug, description, category_id, grade_id) values ('Bad slug', 'Bad Slug!', 'long enough description', $1, $2)`, [cat, grade]).then(() => "allowed").catch(() => "blocked");
  check("invalid slugs are rejected", badSlug === "blocked");
  const badCompare = await db.query(`insert into public.resources (title, slug, description, category_id, grade_id, price, compare_at_price) values ('Bad promo', 'bad-promo', 'long enough description', $1, $2, 100, 50)`, [cat, grade]).then(() => "allowed").catch(() => "blocked");
  check("promo 'was' price must exceed the price", badCompare === "blocked");
  await db.query(`update public.resources set file_hash = 'abc123' where id = $1`, [r1]);
  const dupHash = await db.query(`update public.resources set file_hash = 'abc123' where id = $1`, [r2]).then(() => "allowed").catch(() => "blocked");
  check("duplicate file hashes are rejected (duplicate detection)", dupHash === "blocked");
  // (the last-admin guard forbids suspending the only admin, so a helper admin exists for this check)
  const helper = "00000000-0000-4000-8000-0000000000a9";
  await db.query(`insert into auth.users (id, email) values ($1, 'helper@example.test')`, [helper]);
  await db.exec(`update public.profiles set role = 'admin' where id = '${helper}'`);
  await db.exec(`update public.profiles set status = 'suspended' where id = '${ids.admin}'`);
  const suspendedAdmin = await as(ADMIN, `insert into public.resources (title, slug, description, category_id, grade_id) values ('Nope', 'nope-res', 'long enough description', '${cat}', '${grade}')`);
  check("a suspended admin loses admin rights immediately", denied(suspendedAdmin));
  await db.exec(`update public.profiles set status = 'active' where id = '${ids.admin}'`);
  await db.query(`delete from public.profiles where id = $1`, [helper]);
  await db.query(`delete from auth.users where id = $1`, [helper]);

  // ---------- orders, payments, purchases ----------
  console.log("\nOrders, payments and purchases");
  const userOrder = await as(A, `insert into public.orders (user_id, total_amount, payment_status) values ($1, 0, 'paid')`, [ids.a]);
  check("users CANNOT create orders directly", denied(userOrder), userOrder.error ?? "no error");
  const userPurchase = await as(A, `insert into public.purchases (user_id, resource_id, order_id) values ($1, $2, gen_random_uuid())`, [ids.a, r1]);
  check("users CANNOT grant themselves a purchase", denied(userPurchase), userPurchase.error ?? "no error");
  const userPay = await as(A, `insert into public.payments (order_id, user_id, amount, phone_number, transaction_status) values (gen_random_uuid(), $1, 50, '254712345678', 'success')`, [ids.a]);
  check("users CANNOT fabricate payments", denied(userPay), userPay.error ?? "no error");

  const order = (await as<{ id: string }>(SERVICE, `insert into public.orders (user_id, subtotal_amount, total_amount) values ($1, 50, 50) returning id`, [ids.a])).rows[0].id;
  await as(SERVICE, `insert into public.order_items (order_id, resource_id, price_at_purchase) values ($1, $2, 50)`, [order, r1]);

  const paidNoPay = await as(SERVICE, `update public.orders set payment_status = 'paid' where id = $1`, [order]);
  check("order CANNOT be marked paid without a successful payment", Boolean(paidNoPay.error), paidNoPay.error ?? "no error");
  const successNoReceipt = await as(SERVICE, `insert into public.payments (order_id, user_id, amount, phone_number, transaction_status) values ($1, $2, 50, '254712345678', 'success')`, [order, ids.a]);
  check("payment CANNOT be 'success' without an M-Pesa receipt", Boolean(successNoReceipt.error));
  const badPhone = await as(SERVICE, `insert into public.payments (order_id, user_id, amount, phone_number) values ($1, $2, 50, '0712345678')`, [order, ids.a]);
  check("payment phone numbers must be in 2547XXXXXXXX format", Boolean(badPhone.error));
  const pay = (await as<{ id: string }>(SERVICE, `insert into public.payments (order_id, user_id, amount, phone_number, checkout_request_id, transaction_status) values ($1, $2, 30, '254712345678', 'ws_CO_1', 'initiated') returning id`, [order, ids.a])).rows[0].id;
  const wrongAmount = await as(SERVICE, `update public.payments set transaction_status = 'success', mpesa_receipt_number = 'QWE123' where id = $1`, [pay]);
  check("(setup) payment row for the wrong amount can be recorded", !wrongAmount.error);
  const wrongAmountPaid = await as(SERVICE, `update public.orders set payment_status = 'paid' where id = $1`, [order]);
  check("order CANNOT be marked paid when the paid amount is short", Boolean(wrongAmountPaid.error), wrongAmountPaid.error ?? "no error");
  const dupCheckout = await as(SERVICE, `insert into public.payments (order_id, user_id, amount, phone_number, checkout_request_id) values ($1, $2, 50, '254712345678', 'ws_CO_1')`, [order, ids.a]);
  check("checkout request ids are unique", Boolean(dupCheckout.error));

  const pay2 = (await as<{ id: string }>(SERVICE, `insert into public.payments (order_id, user_id, amount, phone_number, checkout_request_id, transaction_status, mpesa_receipt_number) values ($1, $2, 50, '254712345678', 'ws_CO_2', 'success', 'RCP00001') returning id`, [order, ids.a])).rows[0].id;
  const dupReceipt = await as(SERVICE, `insert into public.payments (order_id, user_id, amount, phone_number, checkout_request_id, transaction_status, mpesa_receipt_number) values ($1, $2, 50, '254712345678', 'ws_CO_3', 'success', 'RCP00001')`, [order, ids.a]);
  check("an M-Pesa receipt can only be used once (replay protection)", Boolean(dupReceipt.error));

  const earlyPurchase = await as(SERVICE, `insert into public.purchases (user_id, resource_id, order_id, payment_id) values ($1, $2, $3, $4)`, [ids.a, r1, order, pay2]);
  check("purchase CANNOT be created while the order is unpaid", Boolean(earlyPurchase.error), earlyPurchase.error ?? "no error");
  const markPaid = await as(SERVICE, `update public.orders set payment_status = 'paid', order_status = 'completed' where id = $1`, [order]);
  check("order CAN be marked paid once the full payment is verified", !markPaid.error, markPaid.error);
  const wrongOwner = await as(SERVICE, `insert into public.purchases (user_id, resource_id, order_id, payment_id) values ($1, $2, $3, $4)`, [ids.b, r1, order, pay2]);
  check("purchase must belong to the order's owner", Boolean(wrongOwner.error));
  const wrongRes = await as(SERVICE, `insert into public.purchases (user_id, resource_id, order_id, payment_id) values ($1, $2, $3, $4)`, [ids.a, r2, order, pay2]);
  check("purchase must be for a resource in the order", Boolean(wrongRes.error));
  const purchase = await as<{ id: string }>(SERVICE, `insert into public.purchases (user_id, resource_id, order_id, payment_id) values ($1, $2, $3, $4) returning id`, [ids.a, r1, order, pay2]);
  check("a verified purchase can be recorded", purchase.rows.length === 1, purchase.error);
  const dupPurchase = await as(SERVICE, `insert into public.purchases (user_id, resource_id, order_id, payment_id) values ($1, $2, $3, $4)`, [ids.a, r1, order, pay2]);
  check("duplicate purchases are prevented", Boolean(dupPurchase.error));
  const count = (await db.query<{ purchase_count: number }>(`select purchase_count from public.resources where id = $1`, [r1])).rows[0].purchase_count;
  check("purchase_count increments on sale", count === 1);

  const aOrders = await as(A, `select id from public.orders`);
  const bOrders = await as(B, `select id from public.orders`);
  check("user sees own orders", aOrders.rows.length === 1);
  check("user CANNOT see other people's orders", bOrders.rows.length === 0);
  check("user sees own purchases", (await as(A, `select id from public.purchases`)).rows.length === 1);
  check("user CANNOT see other people's purchases", (await as(B, `select id from public.purchases`)).rows.length === 0);
  check("user CANNOT see other people's payments", (await as(B, `select id from public.payments`)).rows.length === 0);
  const rawPayload = await as(A, `select callback_data from public.payments`);
  check("raw Safaricom callback payload is hidden from users", denied(rawPayload));
  const aPay = await as(A, `select amount, mpesa_receipt_number, transaction_status from public.payments`);
  check("user can see their own payment status and receipt", aPay.rows.length === 2);
  check("admin can see all orders", (await as(ADMIN, `select id from public.orders`)).rows.length === 1);
  const delOrder = await as(A, `delete from public.orders`);
  check("users CANNOT delete orders", denied(delOrder));

  // buyers keep access
  await db.exec(`update public.resources set status = 'unpublished' where id = '${r1}'`);
  check("buyer keeps access to an unpublished resource they bought", (await as(A, `select id from public.resources where id = $1`, [r1])).rows.length === 1);
  check("non-buyers cannot see the unpublished resource", (await as(B, `select id from public.resources where id = $1`, [r1])).rows.length === 0);
  check("anon cannot see the unpublished resource", (await as(anon, `select id from public.resources where id = $1`, [r1])).rows.length === 0);
  await db.exec(`update public.resources set status = 'published' where id = '${r1}'`);

  // ---------- checkout and settlement ----------
  console.log("\nCheckout and payment settlement");
  const rA = (await mkResource("paid-a", "published", "files/a.pdf", 100)).rows[0].id;
  const rB = (await mkResource("paid-b", "published", "files/b.pdf", 200)).rows[0].id;
  const rFree = (await mkResource("free-one", "published", "files/free.pdf", 0)).rows[0].id;
  const rpc = async <T = Record<string, unknown>>(actor: Actor, fn: string, sql: string, params: unknown[]) => {
    const res = await as<{ r: T }>(actor, `select public.${fn}(${sql}) as r`, params);
    return { value: res.rows[0]?.r, error: res.error };
  };
  type Checkout = { order_id: string; payment_id?: string; free: boolean; total: number };
  const checkout = (uid: string, resourceIds: string[], phone = "254712345678") =>
    rpc<Checkout>(SERVICE, "create_checkout", "$1, $2::uuid[], $3", [uid, resourceIds, phone]);
  const clearInFlight = () => db.exec(`update public.payments set created_at = now() - interval '10 minutes' where transaction_status in ('initiated','pending')`);
  const settle = (checkoutId: string, code: number, desc: string, amount: number | null, receipt: string | null) =>
    rpc<string>(SERVICE, "settle_payment", "$1, $2, $3, $4, $5, $6::jsonb", [checkoutId, code, desc, amount, receipt, JSON.stringify({ test: true, checkoutId })]);
  const attach = (paymentId: string, checkoutId: string) => rpc<string>(SERVICE, "attach_stk_request", "$1, $2, $3", [paymentId, `mr_${checkoutId}`, checkoutId]);
  const state = async (orderId: string) =>
    (await db.query<{ ps: string; os: string; pay: string; purchases: number }>(
      `select o.payment_status ps, o.order_status os,
              (select transaction_status from public.payments where order_id = o.id order by created_at desc limit 1) pay,
              (select count(*)::int from public.purchases where order_id = o.id) purchases
       from public.orders o where o.id = $1`, [orderId])).rows[0];

  for (const fn of ["create_checkout", "settle_payment", "attach_stk_request", "fail_initiated_payment"]) {
    const args = fn === "create_checkout" ? "$1, array[]::uuid[], '254712345678'"
      : fn === "settle_payment" ? "'x', 0, 'x', 1, 'x', '{}'::jsonb"
      : fn === "attach_stk_request" ? "gen_random_uuid(), 'm', 'c'" : "gen_random_uuid(), 'x'";
    const params = fn === "create_checkout" ? [ids.a] : [];
    const asUser = await rpc(A, fn, args, params);
    const asAnon = await rpc(anon, fn, args, params);
    check(`${fn}() is NOT callable by logged-in users or anonymous visitors`, denied(asUser) && denied(asAnon), `${asUser.error ?? "ok"} / ${asAnon.error ?? "ok"}`);
  }
  const hiddenCore = await rpc(SERVICE, "settle_payment_core", "'x', 0, 'x', 1, 'x', '{}'::jsonb", []);
  check("the internal settle_payment_core() is not callable even by the service role API", Boolean(hiddenCore.error));

  const expectErr = async (label: string, p: Promise<{ error?: string }>, code: string) => {
    const r = await p;
    check(label, Boolean(r.error && r.error.includes(code)), r.error ?? "no error");
  };
  await expectErr("empty cart is rejected", checkout(ids.b, []), "empty_cart");
  await expectErr("a draft (unpublished) resource cannot be bought", checkout(ids.b, [r2]), "resource_unavailable");
  await expectErr("a resource that does not exist cannot be bought", checkout(ids.b, ["00000000-0000-4000-8000-00000000dead"]), "resource_unavailable");
  await expectErr("a resource you already own cannot be bought again", checkout(ids.a, [r1, rA]), "already_purchased");
  await expectErr("a paid checkout needs a valid 2547XXXXXXXX phone number", checkout(ids.b, [rA], "0712345678"), "invalid_phone");
  await expectErr("unknown users are rejected", checkout("00000000-0000-4000-8000-00000000beef", [rA]), "user_not_found");
  await db.exec(`update public.profiles set status = 'suspended' where id = '${ids.b}'`);
  await expectErr("suspended accounts cannot check out", checkout(ids.b, [rA]), "account_inactive");
  await db.exec(`update public.profiles set status = 'active' where id = '${ids.b}'`);

  // happy path: prices come from the database
  const c1 = (await checkout(ids.b, [rA, rB, rA])).value!; // duplicate id in the request is ignored
  check("total is computed from database prices (100 + 200)", c1.total === 300 && c1.free === false, JSON.stringify(c1));
  const items = (await db.query<{ n: number; sum: number }>(`select count(*)::int n, sum(price_at_purchase)::int sum from public.order_items where order_id = $1`, [c1.order_id])).rows[0];
  check("order items snapshot the price at purchase and ignore duplicates", items.n === 2 && items.sum === 300);
  const st0 = await state(c1.order_id);
  check("a new paid order starts pending with an 'initiated' payment and no purchases", st0.ps === "pending" && st0.pay === "initiated" && st0.purchases === 0);
  await expectErr("a second checkout while a prompt is in flight is blocked", checkout(ids.b, [rA]), "payment_in_progress");

  check("unknown CheckoutRequestID is logged but changes nothing", (await settle("ws_unknown", 0, "ok", 300, "NOPE000001")).value === "unknown_payment");
  check("settle before the push is attached does not settle the payment", (await state(c1.order_id)).pay === "initiated");
  const attached = await attach(c1.payment_id!, "ws_CO_c1");
  check("attaching the Daraja request replays an early callback (none yet) and sets pending", attached.value === "pending" && (await state(c1.order_id)).pay === "pending");
  await expectErr("a payment can only be attached once", attach(c1.payment_id!, "ws_CO_other"), "payment_not_initiated");

  const mismatch = await settle("ws_CO_c1", 0, "ok", 150, "MISMATCH01");
  check("a success callback for the WRONG amount is rejected", mismatch.value === "amount_mismatch", String(mismatch.value ?? mismatch.error));
  let st = await state(c1.order_id);
  check("amount mismatch grants nothing and flags the payment for review", st.ps === "failed" && st.pay === "failed" && st.purchases === 0);
  check("a settled-as-failed payment cannot be revived by a later callback", (await settle("ws_CO_c1", 0, "ok", 300, "REVIVE00001")).value === "already_processed" && (await state(c1.order_id)).purchases === 0);

  // second attempt: success without a receipt is never trusted
  await clearInFlight();
  const c2 = (await checkout(ids.b, [rA, rB])).value!;
  await attach(c2.payment_id!, "ws_CO_c2");
  check("a success callback WITHOUT a receipt number is not accepted", (await settle("ws_CO_c2", 0, "ok", 300, null)).value === "invalid" && (await state(c2.order_id)).pay === "pending");
  check("a success callback WITHOUT an amount is not accepted", (await settle("ws_CO_c2", 0, "ok", null, "NOAMOUNT01")).value === "invalid");

  const good = await settle("ws_CO_c2", 0, "The service request is processed successfully.", 300, "RCPTGOOD01");
  check("a correct callback settles the payment", good.value === "success", String(good.value ?? good.error));
  st = await state(c2.order_id);
  check("order becomes paid/completed and BOTH resources are granted", st.ps === "paid" && st.os === "completed" && st.pay === "success" && st.purchases === 2);
  const counts2 = (await db.query<{ id: string; purchase_count: number }>(`select id, purchase_count from public.resources where id in ($1, $2)`, [rA, rB])).rows;
  check("purchase_count rises exactly once per resource", counts2.every((r) => r.purchase_count === 1));
  const receipt = (await db.query<{ mpesa_receipt_number: string }>(`select mpesa_receipt_number from public.payments where order_id = $1`, [c2.order_id])).rows[0];
  check("the M-Pesa receipt is stored", receipt.mpesa_receipt_number === "RCPTGOOD01");

  const replay = await settle("ws_CO_c2", 0, "ok", 300, "RCPTGOOD01");
  const afterReplay = await state(c2.order_id);
  const counts3 = (await db.query<{ purchase_count: number }>(`select purchase_count from public.resources where id = $1`, [rA])).rows[0];
  check("replaying the same callback is idempotent (no double grant, no double count)", replay.value === "already_processed" && afterReplay.purchases === 2 && counts3.purchase_count === 1);
  await expectErr("buying owned items again is now blocked", checkout(ids.b, [rA]), "already_purchased");

  // receipt replay across payments
  const rC = (await mkResource("paid-c", "published", "files/c.pdf", 120)).rows[0].id;
  const c3 = (await checkout(ids.b, [rC])).value!;
  await attach(c3.payment_id!, "ws_CO_c3");
  const dupRec = await settle("ws_CO_c3", 0, "ok", 120, "RCPTGOOD01");
  check("a receipt already used for another order is rejected (replay/forgery)", dupRec.value === "duplicate_receipt");
  st = await state(c3.order_id);
  check("…and nothing is granted for it", st.ps === "pending" && st.pay === "pending" && st.purchases === 0);

  // cancelled / failed / timeout
  const cancelled = await settle("ws_CO_c3", 1032, "Request cancelled by user", null, null);
  st = await state(c3.order_id);
  check("user cancelling the prompt (1032) marks payment and order cancelled", cancelled.value === "cancelled" && st.ps === "cancelled" && st.pay === "cancelled" && st.purchases === 0);
  check("a success callback after a cancellation is not trusted", (await settle("ws_CO_c3", 0, "ok", 120, "AFTERCANCEL1")).value === "already_processed" && (await state(c3.order_id)).purchases === 0);

  await clearInFlight();
  const c4 = (await checkout(ids.b, [rC])).value!;
  await attach(c4.payment_id!, "ws_CO_c4");
  check("insufficient funds / wrong PIN (any other code) marks the payment failed", (await settle("ws_CO_c4", 1, "The balance is insufficient", null, null)).value === "failed" && (await state(c4.order_id)).ps === "failed");

  await clearInFlight();
  const c5 = (await checkout(ids.b, [rC])).value!;
  await attach(c5.payment_id!, "ws_CO_c5");
  check("an unreachable handset (1037) is recorded as a timeout", (await settle("ws_CO_c5", 1037, "DS timeout", null, null)).value === "timeout" && (await state(c5.order_id)).pay === "timeout");
  const late = await settle("ws_CO_c5", 0, "ok", 120, "LATEPAID001");
  st = await state(c5.order_id);
  check("a late success after a timeout is still honoured (the customer really paid)", late.value === "success" && st.ps === "paid" && st.purchases === 1);

  // callback beats the attach call
  await clearInFlight();
  const rD = (await mkResource("paid-d", "published", "files/d.pdf", 80)).rows[0].id;
  const c6 = (await checkout(ids.a, [rD])).value!;
  const early = await settle("ws_CO_c6", 0, "ok", 80, "EARLYCB0001");
  check("an early callback is logged as unknown_payment", early.value === "unknown_payment");
  const replayed = await attach(c6.payment_id!, "ws_CO_c6");
  st = await state(c6.order_id);
  check("attaching afterwards replays the early callback and settles the order", replayed.value === "success" && st.ps === "paid" && st.purchases === 1);

  // direct push failure
  await clearInFlight();
  const rE = (await mkResource("paid-e", "published", "files/e.pdf", 60)).rows[0].id;
  const c7 = (await checkout(ids.a, [rE])).value!;
  await rpc(SERVICE, "fail_initiated_payment", "$1, $2", [c7.payment_id, "Daraja rejected the request"]);
  st = await state(c7.order_id);
  check("a rejected STK push fails the payment and order cleanly", st.pay === "failed" && st.ps === "failed" && st.purchases === 0);
  await clearInFlight();
  check("…and the customer can try again straight away", Boolean((await checkout(ids.a, [rE])).value?.order_id));

  // price changes are respected for NEW orders only
  await clearInFlight();
  await db.exec(`update public.resources set price = 90 where id = '${rA}'`);
  const rF = (await mkResource("paid-f", "published", "files/f.pdf", 70)).rows[0].id;
  const c8 = (await checkout(ids.b, [rF])).value!;
  check("orders always use the current database price", c8.total === 70);
  await db.exec(`update public.resources set price = 100 where id = '${rA}'`);
  check("an old order keeps the price it was bought at", (await db.query<{ p: number }>(`select price_at_purchase p from public.order_items where order_id = $1 and resource_id = $2`, [c2.order_id, rA])).rows[0].p === 100);

  // free resources
  const freeOrder = (await checkout(ids.b, [rFree])).value!;
  st = await state(freeOrder.order_id);
  check("free resources are granted immediately without any payment", freeOrder.free === true && st.ps === "paid" && st.purchases === 1 && st.pay === null);
  await expectErr("a free resource cannot be claimed twice", checkout(ids.b, [rFree]), "already_purchased");

  // visibility of the new data
  const bCallbacks = await as(B, `select id from public.mpesa_callbacks`);
  check("customers CANNOT read the callback audit log", bCallbacks.rows.length === 0);
  const writeLog = await as(B, `insert into public.mpesa_callbacks (outcome, payload) values ('success', '{}')`);
  check("customers CANNOT write to the callback audit log", denied(writeLog));
  check("admins can read the callback audit log", (await as(ADMIN, `select id from public.mpesa_callbacks`)).rows.length > 5);
  const bPayments = await as(B, `select transaction_status from public.payments where order_id = $1`, [c2.order_id]);
  check("a customer can read the status of their own payment", bPayments.rows.length === 1);
  check("another customer cannot see it", (await as(A, `select id from public.payments where order_id = $1`, [c2.order_id])).rows.length === 0);

  // ---------- downloads ----------
  console.log("\nSecure downloads");
  const dl = (uid: string, rid: string) => rpc<{ storage_path: string; used: number; limit: number }>(SERVICE, "record_download", "$1, $2", [uid, rid]);
  const dlNo = await rpc(A, "record_download", "$1, $2", [ids.a, rA]);
  check("record_download() is NOT callable by users or anonymous visitors", denied(dlNo) && denied(await rpc(anon, "record_download", "$1, $2", [ids.a, rA])));
  await expectErr("a user cannot download something they never bought", dl(ids.a, rB), "not_purchased");
  await expectErr("one user cannot download another user's purchase", dl(ids.a, rFree), "not_purchased");
  const first = await dl(ids.b, rA);
  check("a buyer gets the private storage path and the download is recorded", first.value?.storage_path === "files/a.pdf" && first.value.used === 1 && first.value.limit === 10, first.error);
  await db.exec(`update public.app_settings set value = '3'::jsonb where key = 'download_limit_per_purchase'`);
  await dl(ids.b, rA); // 2
  await dl(ids.b, rA); // 3
  await expectErr("downloads stop at the configured limit", dl(ids.b, rA), "download_limit_reached");
  const usedRows = (await db.query<{ n: number }>(`select count(*)::int n from public.downloads where user_id = $1 and resource_id = $2`, [ids.b, rA])).rows[0].n;
  check("a refused download is not recorded", usedRows === 3);
  check("the limit is per resource, not per user", Boolean((await dl(ids.b, rB)).value?.storage_path));
  await db.exec(`update public.app_settings set value = '0'::jsonb where key = 'download_limit_per_purchase'`);
  check("a limit of 0 means unlimited", Boolean((await dl(ids.b, rA)).value?.storage_path));
  await db.exec(`update public.app_settings set value = '10'::jsonb where key = 'download_limit_per_purchase'`);
  await db.exec(`update public.resources set status = 'unpublished' where id = '${rA}'`);
  check("buyers can still download after the resource is unpublished", Boolean((await dl(ids.b, rA)).value?.storage_path));
  await db.exec(`update public.resources set status = 'published' where id = '${rA}'`);
  await db.exec(`update public.profiles set status = 'suspended' where id = '${ids.b}'`);
  await expectErr("suspended accounts cannot download", dl(ids.b, rA), "account_inactive");
  await db.exec(`update public.profiles set status = 'active' where id = '${ids.b}'`);
  check("users see their own download history only", (await as(B, `select id from public.downloads`)).rows.length >= 4 && (await as(A, `select id from public.downloads where resource_id = $1`, [rA])).rows.length === 0);

  // ---------- admin support ----------
  console.log("\nAdmin support");
  check("admin_overview() is not callable by users, admins-via-API or anon", denied(await rpc(A, "admin_overview", "", [])) && denied(await rpc(ADMIN, "admin_overview", "", [])) && denied(await rpc(anon, "admin_overview", "", [])));
  check("admin_report() is not callable via the API", denied(await rpc(ADMIN, "admin_report", "current_date, current_date", [])));
  const ov = (await rpc<Record<string, number>>(SERVICE, "admin_overview", "", [])).value!;
  const realRevenue = (await db.query<{ s: number }>(`select coalesce(sum(amount),0)::int s from public.payments where transaction_status = 'success'`)).rows[0].s;
  check("overview revenue equals the sum of successful payments", Number(ov.revenue_total) === realRevenue && realRevenue > 0, JSON.stringify(ov));
  check("overview counts users and published resources", Number(ov.users_total) === 3 && Number(ov.resources_published) >= 5);
  check("overview flags the amount-mismatch payment for review", Number(ov.needs_review) >= 1, String(ov.needs_review));
  const rep = (await rpc<{ orders: number; revenue: number; daily: { day: string; revenue: number }[]; top: { title: string; sales: number }[]; categories: { name: string }[] }>(
    SERVICE, "admin_report", "(current_date - 1), (current_date + 1)", [])).value!;
  check("report revenue matches the database", Number(rep.revenue) === realRevenue && Number(rep.orders) >= 4, JSON.stringify(rep.revenue));
  check("report lists daily totals, top resources and categories", rep.daily.length >= 1 && rep.top.length >= 1 && rep.categories.length >= 1);
  const none = (await rpc<{ orders: number; revenue: number; daily: unknown[] }>(SERVICE, "admin_report", "'2020-01-01', '2020-01-31'", [])).value!;
  check("an empty period reports zeros, not errors", Number(none.revenue) === 0 && none.daily.length === 0);

  const adm2 = "00000000-0000-4000-8000-0000000000a2";
  await db.query(`insert into auth.users (id, email, raw_user_meta_data) values ($1, 'admin2@example.test', '{}')`, [adm2]);
  const demoteOnly = await db.query(`update public.profiles set role = 'customer' where id = $1`, [ids.admin]).then(() => "allowed").catch((e: Error) => e.message);
  check("the last active admin cannot be demoted", demoteOnly.includes("last_admin"), demoteOnly);
  const suspendOnly = await db.query(`update public.profiles set status = 'suspended' where id = $1`, [ids.admin]).then(() => "allowed").catch((e: Error) => e.message);
  check("the last active admin cannot be suspended", suspendOnly.includes("last_admin"), suspendOnly);
  await db.query(`update public.profiles set role = 'admin' where id = $1`, [adm2]);
  const demoteOk = await db.query(`update public.profiles set role = 'customer' where id = $1`, [adm2]).then(() => "ok").catch((e: Error) => e.message);
  check("an admin CAN be demoted while another active admin exists", demoteOk === "ok", demoteOk);
  await db.query(`delete from public.profiles where id = $1`, [adm2]);
  await db.query(`delete from auth.users where id = $1`, [adm2]);

  check("customers cannot read the audit log", (await as(A, `select id from public.admin_audit_log`)).rows.length === 0);
  check("customers CANNOT write to the audit log", denied(await as(A, `insert into public.admin_audit_log (action) values ('hack')`)));
  await db.query(`insert into public.admin_audit_log (admin_id, action, target_type) values ($1, 'test.action', 'test')`, [ids.admin]);
  check("admins can read the audit log", (await as(ADMIN, `select id from public.admin_audit_log`)).rows.length === 1);

  // ---------- reviews / saved / applications ----------
  console.log("\nReviews, saved resources, contributor applications");
  const noBuy = await as(B, `insert into public.reviews (user_id, resource_id, rating) values ($1, $2, 5)`, [ids.b, r1]);
  check("only buyers can review (no fake reviews)", denied(noBuy), noBuy.error ?? "no error");
  const buyReview = await as(A, `insert into public.reviews (user_id, resource_id, rating, comment) values ($1, $2, 4, 'Useful')`, [ids.a, r1]);
  check("a buyer can review", !buyReview.error, buyReview.error);
  const impersonate = await as(A, `insert into public.reviews (user_id, resource_id, rating) values ($1, $2, 1)`, [ids.b, r1]);
  check("cannot post a review as someone else", denied(impersonate));
  const anonReview = await as(anon, `select rating, comment from public.reviews`);
  check("anyone can read review ratings", anonReview.rows.length === 1);
  const reviewer = await as(anon, `select user_id from public.reviews`);
  check("reviewer identity is not exposed", denied(reviewer));
  const bReview = await as(B, `insert into public.reviews (user_id, resource_id, rating, comment) values ($1, $2, 5, 'Great')`, [ids.b, rA]);
  check("a buyer of a different resource can review that one too", !bReview.error, bReview.error);
  const bUpdate = await as(B, `update public.reviews set rating = 3, comment = 'Updated' where resource_id = $1 returning rating`, [rA]);
  check("a buyer can update their own review (filtering by resource only)", bUpdate.rows.length === 1 && (bUpdate.rows[0] as { rating: number }).rating === 3, bUpdate.error);
  const aRevertsB = await as(A, `update public.reviews set rating = 1 where resource_id = $1 returning rating`, [rA]);
  check("another user cannot change someone else's review", aRevertsB.rows.length === 0);
  const hasAvg = await as(anon, `select avg(rating)::float a, count(*)::int n from public.reviews where resource_id = $1`, [rA]);
  check("public can compute a resource's average rating", (hasAvg.rows[0] as { n: number }).n === 1);

  const save = await as(A, `insert into public.saved_resources (user_id, resource_id) values ($1, $2)`, [ids.a, r1]);
  check("user can save a resource", !save.error, save.error);
  const saveAs = await as(A, `insert into public.saved_resources (user_id, resource_id) values ($1, $2)`, [ids.b, r1]);
  check("cannot save on behalf of another user", denied(saveAs));
  check("saved list is private", (await as(B, `select id from public.saved_resources`)).rows.length === 0);

  const app = await as(A, `insert into public.contributor_applications (user_id, bio) values ($1, 'I write lesson plans')`, [ids.a]);
  check("user can apply to be a contributor", !app.error, app.error);
  const selfApprove = await as(B, `insert into public.contributor_applications (user_id, application_status) values ($1, 'approved')`, [ids.b]);
  check("user cannot self-approve a contributor application", denied(selfApprove));
  check("applications are private", (await as(B, `select id from public.contributor_applications`)).rows.length === 0);

  // ---------- coupons / settings ----------
  console.log("\nAdmin-only tables");
  check("coupons are not readable by users", (await as(A, `select id from public.coupons`)).rows.length === 0);
  const userCoupon = await as(A, `insert into public.coupons (code, discount_type, discount_value) values ('FREE100', 'percent', 100)`);
  check("users CANNOT create coupons", denied(userCoupon));
  check("settings are not readable by users", (await as(A, `select key from public.app_settings`)).rows.length === 0);
  check("admin can read settings", (await as(ADMIN, `select key from public.app_settings`)).rows.length === 2);

  // ---------- storage ----------
  console.log("\nStorage");
  const buckets = (await db.query<{ id: string; public: boolean }>(`select id, public from storage.buckets order by id`)).rows;
  check("paid-files bucket is private", buckets.find((b) => b.id === "resources")?.public === false);
  check("cover/preview/promo buckets are public", ["covers", "previews", "promo"].every((id) => buckets.find((b) => b.id === id)?.public === true));
  await db.exec(`insert into storage.objects (bucket_id, name) values ('resources', 'files/r1.pdf')`);
  check("paid files cannot be listed or read by anonymous users", (await as(anon, `select name from storage.objects where bucket_id = 'resources'`)).rows.length === 0);
  check("paid files cannot be listed or read by logged-in users (even buyers)", (await as(A, `select name from storage.objects where bucket_id = 'resources'`)).rows.length === 0);
  const userUpload = await as(A, `insert into storage.objects (bucket_id, name) values ('covers', 'evil.png')`);
  check("customers CANNOT upload to any bucket", denied(userUpload), userUpload.error ?? "no error");
  await as(A, `delete from storage.objects where bucket_id = 'resources'`);
  const stillThere = (await db.query<{ n: number }>(`select count(*)::int n from storage.objects where bucket_id = 'resources'`)).rows[0].n;
  check("customers CANNOT delete stored files", stillThere === 1, `${stillThere} files left`);
  const adminUpload = await as(ADMIN, `insert into storage.objects (bucket_id, name) values ('covers', 'ok.png')`);
  check("admin CAN upload covers", !adminUpload.error, adminUpload.error);

  // ---------- result ----------
  console.log(`\n${passed} passed, ${failures.length} failed`);
  if (failures.length) {
    console.log("Failed:\n - " + failures.join("\n - "));
    process.exit(1);
  }
}

main().catch((e) => {
  console.error("Test run crashed:", e);
  process.exit(1);
});
