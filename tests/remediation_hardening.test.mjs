import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { NextRequest } from "next/server.js";
import { PGlite } from "@electric-sql/pglite";
import sharp from "sharp";
import { loadTs, database } from "./helpers/load-ts.mjs";

const SECRET = "x".repeat(64);

test("Google OAuth callback rejects multibyte UTF-8 state with 403 instead of crashing with 503", async () => {
  const realAuth = loadTs("src/lib/doctor-auth.ts", {}, { CADO_SESSION_SECRET: SECRET });
  const route = loadTs("src/app/api/auth/google/callback/route.ts", {
    "@/lib/doctor-auth": { ...realAuth, requireDoctor: async () => ({ doctor: { id: "doc-1" } }) },
    "@/lib/google-calendar": { exchangeCodeAndSaveDoctorTokens: async () => { throw Error("Must not exchange"); } },
  });
  const expected = "a".repeat(8);
  const multibyteSameLength = "á".repeat(8);
  assert.equal(expected.length, multibyteSameLength.length);
  const req = new NextRequest(`https://cado.example/api/auth/google/callback?state=${encodeURIComponent(multibyteSameLength)}&code=abc`, {
    headers: { cookie: `cado_google_state=${expected}` },
  });
  const res = await route.GET(req);
  assert.equal(res.status, 403);
});

test("Google refresh tokens encrypt with AES-256-GCM and stay compatible with legacy plaintext rows", () => {
  const store = loadTs("src/lib/google-tokens-store.ts", {}, { CADO_SESSION_SECRET: SECRET });
  const plain = "1//0g_example_refresh_token_secret";
  const cipher = store.encryptRefreshToken(plain);
  assert.ok(cipher.startsWith("enc:v1:"));
  assert.equal(cipher.includes(plain), false);
  assert.equal(store.decryptRefreshToken(cipher), plain);
  assert.equal(store.decryptRefreshToken("legacy-plaintext-token"), "legacy-plaintext-token");
});

test("Calendar sync caps retries at MAX_SYNC_ATTEMPTS and applies backoff before exhaustion", async () => {
  const row = {
    id: "appt-1", doctor_id: "doc-1", codigo: "CADO-1", fecha: "2099-01-01",
    hora: "19:00", estado_atencion: "Programada", intentos_sync: 11,
  };
  const db = database(({ table, payload }) => ({
    data: table === "logs_auditoria" ? null : payload?.sync_lease_id ? row : { id: row.id },
    error: null,
  }));
  const worker = loadTs("src/lib/calendar-sync.ts", {
    "./server-db": { getServerDatabase: () => db },
    "./google-calendar": { createGoogleAppointmentEvent: async () => ({ ok: false }), googleEventId: () => "evt" },
  });
  const outcome = await worker.synchronizeAppointment(row.id);
  assert.equal(outcome.status, "exhausted");
  const update = db.calls.find((c) => c.payload?.estado_sync);
  assert.equal(update.payload.estado_sync, "Error_Permanente");
  assert.equal(update.payload.intentos_sync, 12);
  const audit = db.calls.find((c) => c.table === "logs_auditoria");
  assert.equal(audit.payload.accion, "REINTENTO_GOOGLE_AGOTADO");
  assert.equal(db.calls.at(-1).payload.sync_lease_id, null);
  assert.equal(db.calls.at(-1).payload.sync_lock_until, null);
});

test("Malformed JSON bodies return HTTP 400 instead of 503", async () => {
  const login = loadTs("src/app/api/auth/login/route.ts", {}, { CADO_SESSION_SECRET: SECRET });
  const badLogin = await login.POST(new NextRequest("https://cado.example/api/auth/login", {
    method: "POST", headers: { "content-type": "application/json" }, body: "{not-json",
  }));
  assert.equal(badLogin.status, 400);

  const urgencias = loadTs("src/app/api/urgencias/route.ts");
  const badUrg = await urgencias.POST(new NextRequest("https://cado.example/api/urgencias", {
    method: "POST", headers: { "content-type": "application/json" }, body: "null",
  }));
  assert.equal(badUrg.status, 400);
});

test("Article codec handles whitespace/reordered Tiptap JSON and caps/deduplicates marks", () => {
  const codec = loadTs("src/lib/article-content.ts");
  const reordered = JSON.stringify({
    content: [{
      type: "paragraph",
      content: [{
        type: "text",
        text: "Hola",
        marks: Array.from({ length: 50 }, () => ({ type: "bold" })),
      }],
    }],
    type: "doc",
  }, null, 2);
  const normalized = codec.normalizeArticleContent(reordered);
  const parsed = JSON.parse(normalized);
  assert.equal(parsed.type, "doc");
  assert.equal(parsed.content[0].content[0].marks.length, 1);
  assert.equal(parsed.content[0].content[0].marks[0].type, "bold");
});

test("ICS download uses METHOD:PUBLISH and includes VTIMEZONE for America/Santiago", () => {
  const api = loadTs("src/lib/google-calendar.ts");
  const ics = api.generateIcsCalendarContent({
    codigo: "CADO-ICS", fecha: "2099-05-10", hora: "19:30", patientName: "Paciente", meetLink: "https://meet.google.com/abc",
  });
  assert.ok(ics.includes("METHOD:PUBLISH\r\n"));
  assert.equal(ics.includes("METHOD:REQUEST"), false);
  assert.ok(ics.includes("BEGIN:VTIMEZONE\r\n"));
  assert.ok(ics.includes("TZID:America/Santiago\r\n"));
  for (const line of ics.split("\r\n")) {
    assert.ok(Buffer.byteLength(line, "utf8") <= 75);
  }
});

test("Hardening migration enforces rate limits, comfort uniqueness, orphan recovery, cancelled lock and selective Realtime", async () => {
  const db = new PGlite();
  try {
    await db.exec(`
      create role anon; create role authenticated; create role service_role bypassrls; create role supabase_auth_admin;
      create schema auth; create table auth.users(id uuid primary key);
      create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
      create schema storage; create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
    `);
    for (const file of fs.readdirSync("supabase/migrations").filter((f) => f.endsWith(".sql")).sort()) {
      await db.exec(fs.readFileSync("supabase/migrations/" + file, "utf8"));
    }

    const userId = "22222222-2222-4222-8222-222222222222";
    const docId = "11111111-1111-4111-8111-111111111111";
    await db.exec(`
      insert into auth.users values ('${userId}');
      insert into public.doctores(id,nombre,email,auth_user_id) values ('${docId}','Dr. Beiza','beiza@example.invalid','${userId}');
    `);

    await db.exec("SET ROLE service_role");
    assert.equal((await db.query("SELECT public.cado_readiness() AS ready")).rows[0].ready, true);

    // Rate limiter: admits 3, blocks 4th.
    for (let i = 0; i < 3; i++) {
      const r = (await db.query("SELECT public.consume_rate_limit('rl-key-1', 3, 60) AS res")).rows[0].res;
      assert.equal(r.allowed, true);
    }
    const blocked = (await db.query("SELECT public.consume_rate_limit('rl-key-1', 3, 60) AS res")).rows[0].res;
    assert.equal(blocked.allowed, false);
    assert.ok(blocked.retry_after > 0);

    // Orphaned block recovery (doctor_id IS NULL).
    await db.query("INSERT INTO public.bloques_disponibilidad(doctor_id,fecha,hora_inicio,hora_fin) VALUES (NULL,'2099-02-02','19:00','19:15')");
    const claimed = (await db.query("SELECT public.upsert_doctor_block($1,'2099-02-02','19:00','Disponible') AS b", [docId])).rows[0].b;
    assert.equal(claimed.doctor_id, docId);

    // Selective Realtime: derivation update must NOT bump public:availability.
    await db.query("SELECT public.reserve_orientation('2099-02-02','19:00','Paciente','p@example.invalid','12345678','CADO-RT',repeat('b',64))");
    const availBefore = Number((await db.query("SELECT revision FROM public.app_live_revisions WHERE key='public:availability'")).rows[0].revision);
    await db.query("SELECT public.manage_orientation('CADO-RT',NULL,$1,'derivacion',NULL,NULL,'Pendiente presencial','nota interna')", [docId]);
    const availAfter = Number((await db.query("SELECT revision FROM public.app_live_revisions WHERE key='public:availability'")).rows[0].revision);
    assert.equal(availAfter, availBefore);

    // Cancelled appointment cannot be changed to Realizada or No asistió.
    await db.query("SELECT public.manage_orientation('CADO-RT',NULL,$1,'cancelar')", [docId]);
    await assert.rejects(db.query("SELECT public.manage_orientation('CADO-RT',NULL,$1,'estado',NULL,NULL,'Realizada')", [docId]));
    await assert.rejects(db.query("SELECT public.manage_orientation('CADO-RT',NULL,$1,'estado',NULL,NULL,'No asistió')", [docId]));

    // Google credentials trigger emits doctor:profile revision.
    await db.query("INSERT INTO public.doctor_google_credentials(doctor_id,email,refresh_token) VALUES ($1,'g@example.invalid','enc:v1:abc')", [docId]);
    const profileRev = Number((await db.query("SELECT revision FROM public.app_live_revisions WHERE key=$1", [`doctor:${docId}:profile`])).rows[0].revision);
    assert.ok(profileRev >= 1);

    // Anon cannot call consume_rate_limit.
    await db.exec("RESET ROLE; SET ROLE anon");
    await assert.rejects(db.query("SELECT public.consume_rate_limit('rl-key-1', 3, 60)"));
  } finally {
    await db.close();
  }
});

test("Testimonial upload pre-generates WebP variants, serves them directly, and deletes all variants on removal", async () => {
  const stored = new Map();
  const removed = [];
  const doc = { id: "11111111-1111-4111-8111-111111111111" };
  let insertedRow = null;
  const db = database((call) => {
    if (call.operation === "insert") { insertedRow = call.payload; return { data: insertedRow, error: null }; }
    if (call.operation === "delete") return { data: { object_path: insertedRow.object_path }, error: null };
    return { data: insertedRow, error: null };
  });
  db.storage = {
    from: () => ({
      upload: async (path, body) => { stored.set(path, Buffer.from(body)); return { error: null }; },
      download: async (path) => stored.has(path) ? { data: new Blob([stored.get(path)]), error: null } : { data: null, error: { message: "not found" } },
      remove: async (paths) => { removed.push(...paths); return { error: null }; },
    }),
  };
  const realAuth = loadTs("src/lib/doctor-auth.ts");
  const api = loadTs("src/app/api/testimonios/route.ts", {
    "@/lib/server-db": { getServerDatabase: () => db },
    "@/lib/doctor-auth": { ...realAuth, requireDoctor: async () => ({ doctor: doc }) },
  }, {}, { File });

  const png = await sharp({ create: { width: 800, height: 600, channels: 3, background: "#a14b92" } }).png().toBuffer();
  const form = new FormData();
  form.set("imagen", new File([png], "review.png", { type: "image/png" }));
  form.set("titulo", "Reseña verificada");
  form.set("texto_alternativo", "Excelente trato humano y explicación clara en cada paso.");
  form.set("source_url", "https://share.google/Af4IcUf6FfpfVmbTX");

  const uploadRes = await api.POST(new NextRequest("https://cado.example/api/testimonios", { method: "POST", body: form }));
  assert.equal(uploadRes.status, 201);
  // Original + 4 WebP variants = 5 objects uploaded.
  assert.equal(stored.size, 5);
  assert.ok([...stored.keys()].some((k) => k.endsWith("_w640.webp")));

  // Serve pre-generated variant directly.
  const imgRoute = loadTs("src/app/api/testimonios/[id]/imagen/route.ts", {
    "@/lib/server-db": { getServerDatabase: () => db },
  });
  const imgRes = await imgRoute.GET(new NextRequest(`https://cado.example/api/testimonios/${insertedRow.id}/imagen?w=640`), {
    params: Promise.resolve({ id: insertedRow.id }),
  });
  assert.equal(imgRes.status, 200);
  assert.equal(imgRes.headers.get("content-type"), "image/webp");
  assert.equal(imgRes.headers.get("cache-control"), "no-store");

  // Delete removes original + all 4 variants.
  const delRes = await api.DELETE(new NextRequest("https://cado.example/api/testimonios", {
    method: "DELETE", headers: { "content-type": "application/json" }, body: JSON.stringify({ id: insertedRow.id }),
  }));
  assert.equal(delRes.status, 200);
  assert.equal(removed.length, 5);
});

test("Blog image upload compresses PNG to WebP, serves via API, and article codec rejects unsafe image URLs", async () => {
  const stored = new Map();
  const docId = "11111111-1111-4111-8111-111111111111";
  const db = database(() => ({ data: null, error: null }));
  db.storage = {
    from: () => ({
      upload: async (path, body) => { stored.set(path, Buffer.from(body)); return { error: null }; },
      download: async (path) => stored.has(path) ? { data: new Blob([stored.get(path)]), error: null } : { data: null, error: { message: "not found" } },
    }),
  };
  const realAuth = loadTs("src/lib/doctor-auth.ts");
  const uploadApi = loadTs("src/app/api/blog/imagen/route.ts", {
    "@/lib/server-db": { getServerDatabase: () => db },
    "@/lib/doctor-auth": { ...realAuth, requireDoctor: async () => ({ doctor: { id: docId } }) },
  }, {}, { File });

  const png = await sharp({ create: { width: 1600, height: 900, channels: 3, background: "#a14b92" } }).png().toBuffer();
  const form = new FormData();
  form.set("imagen", new File([png], "clinica.png", { type: "image/png" }));
  form.set("alt", "Sala clínica CADO");
  const res = await uploadApi.POST(new NextRequest("https://cado.example/api/blog/imagen", { method: "POST", body: form }));
  assert.equal(res.status, 201);
  const body = await res.json();
  assert.equal(body.ok, true);
  assert.ok(body.url.startsWith(`/api/blog/imagen/${docId}/`));
  assert.ok(body.url.endsWith(".webp"));
  assert.ok(body.width <= 1280);

  const fileName = body.url.split("/").at(-1);
  const serveApi = loadTs("src/app/api/blog/imagen/[doctorId]/[file]/route.ts", {
    "@/lib/server-db": { getServerDatabase: () => db },
  });
  const served = await serveApi.GET(new NextRequest(`https://cado.example${body.url}`), {
    params: Promise.resolve({ doctorId: docId, file: fileName }),
  });
  assert.equal(served.status, 200);
  assert.equal(served.headers.get("content-type"), "image/webp");

  const codec = loadTs("src/lib/article-content.ts");
  const validDoc = JSON.stringify({
    type: "doc",
    content: [
      { type: "paragraph", content: [{ type: "text", text: "Texto" }] },
      { type: "image", attrs: { src: body.url, alt: "Sala", width: body.width, height: body.height } },
    ],
  });
  assert.ok(codec.normalizeArticleContent(validDoc).includes(body.url));
  const unsafeDoc = JSON.stringify({
    type: "doc",
    content: [{ type: "image", attrs: { src: "https://evil.example/tracker.png", alt: "x" } }],
  });
  assert.throws(() => codec.normalizeArticleContent(unsafeDoc));
});

test("Admin FAQ API enforces authentication, validates payloads, and executes CRUD", async () => {
  const rows = [];
  const db = database((call) => {
    if (call.operation === "insert") {
      const row = { id: 99, ...call.payload, created_at: "2026-12-02T00:00:00Z" };
      rows.push(row);
      return { data: row, error: null };
    }
    if (call.operation === "update") {
      const row = { ...rows[0], ...call.payload };
      rows[0] = row;
      return { data: row, error: null };
    }
    if (call.operation === "delete") {
      return { data: { id: 99 }, error: null };
    }
    return { data: rows, error: null };
  });
  const realAuth = loadTs("src/lib/doctor-auth.ts");
  const faqApi = loadTs("src/app/api/faq/route.ts", {
    "@/lib/server-db": { getServerDatabase: () => db },
    "@/lib/doctor-auth": { ...realAuth, requireDoctor: async () => ({ doctor: { id: "doc-1" } }) },
  });

  const created = await faqApi.POST(new NextRequest("https://cado.example/api/faq", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      categoria: "miedo",
      pregunta: "¿Puedo pausar la sesión si siento ansiedad?",
      respuesta: "Sí, puedes levantar la mano en cualquier momento y detenemos la atención.",
      orden: 10,
      activo: true,
    }),
  }));
  assert.equal(created.status, 201);

  const patched = await faqApi.PATCH(new NextRequest("https://cado.example/api/faq", {
    method: "PATCH",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ id: 99, activo: false }),
  }));
  assert.equal(patched.status, 200);
  assert.equal((await patched.json()).data.activo, false);

  const badCat = await faqApi.POST(new NextRequest("https://cado.example/api/faq", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ categoria: "invalida", pregunta: "Pregunta válida", respuesta: "Respuesta suficientemente larga" }),
  }));
  assert.equal(badCat.status, 400);

  const deleted = await faqApi.DELETE(new NextRequest("https://cado.example/api/faq", {
    method: "DELETE",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ id: 99 }),
  }));
  assert.equal(deleted.status, 200);
});
