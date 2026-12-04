import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { NextRequest } from "next/server.js";
import { PGlite } from "@electric-sql/pglite";
import { loadTs, database } from "./helpers/load-ts.mjs";

test("SQL migration fixes preferencias_confort ON CONFLICT (cuestionario_id) upsert without 42P10", async () => {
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

    await db.exec("SET ROLE service_role");
    const q = (
      await db.query(
        "INSERT INTO public.cuestionarios_perfilamiento (motivo_consulta, nivel_temor, consentimiento_privacidad) VALUES ('Dolor', 'moderado', true) RETURNING id",
      )
    ).rows[0].id;

    // Primer upsert (INSERT)
    await db.query(
      `INSERT INTO public.preferencias_confort (cuestionario_id, ambiente_preferido, solicita_pausas, consent_datos)
       VALUES ($1, 'musica_suave', true, true)
       ON CONFLICT (cuestionario_id) DO UPDATE SET ambiente_preferido = EXCLUDED.ambiente_preferido`,
      [q],
    );
    // Segundo upsert sobre el mismo cuestionario_id (UPDATE, antes fallaba con 42P10)
    await db.query(
      `INSERT INTO public.preferencias_confort (cuestionario_id, ambiente_preferido, solicita_pausas, consent_datos)
       VALUES ($1, 'silencio', true, true)
       ON CONFLICT (cuestionario_id) DO UPDATE SET ambiente_preferido = EXCLUDED.ambiente_preferido`,
      [q],
    );

    const rows = (
      await db.query(
        "SELECT ambiente_preferido FROM public.preferencias_confort WHERE cuestionario_id = $1",
        [q],
      )
    ).rows;
    assert.equal(rows.length, 1);
    assert.equal(rows[0].ambiente_preferido, "silencio");
  } finally {
    await db.close();
  }
});

test("Google Calendar 23:45 slot rolls end time cleanly into next day 00:00 (never T24:00:00)", () => {
  const mod = loadTs("src/lib/google-calendar.ts");
  const url = mod.generateDirectGoogleCalendarUrl({
    codigo: "SAV-2345",
    fecha: "2026-12-31",
    hora: "23:45",
    patientName: "Paciente Prueba",
    meetLink: "https://meet.google.com/abc-defg-hij",
  });
  assert.ok(url.includes("dates=20261231T234500/20270101T000000"), `Unexpected calendar URL: ${url}`);
  assert.ok(!url.includes("T240000"));
});

test("PATCH /api/faq preserves activo/orden when omitted and rejects string booleans", async () => {
  const captured = [];
  const db = database((call) => {
    if (call.operation === "update") {
      captured.push(call.payload);
      return { data: { id: 1, ...call.payload }, error: null };
    }
    return { data: [], error: null };
  });
  const realAuth = loadTs("src/lib/doctor-auth.ts");
  const route = loadTs("src/app/api/faq/route.ts", {
    "@/lib/doctor-auth": { ...realAuth, requireDoctor: async () => ({ doctor: { id: "doc-1" } }) },
    "@/lib/server-db": { getServerDatabase: () => db },
  });

  const okRes = await route.PATCH(
    new NextRequest("https://cado.example/api/faq", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        id: 1,
        categoria: "miedo",
        pregunta: "¿Puedo pedir pausas durante la consulta?",
        respuesta: "Sí, acordamos pausas y señal de mano levantada en todo momento.",
      }),
    }),
  );
  assert.equal(okRes.status, 200);
  assert.equal("activo" in captured[0], false);
  assert.equal("orden" in captured[0], false);

  const badRes = await route.PATCH(
    new NextRequest("https://cado.example/api/faq", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        id: 1,
        categoria: "miedo",
        pregunta: "¿Puedo pedir pausas durante la consulta?",
        respuesta: "Sí, acordamos pausas y señal de mano levantada en todo momento.",
        activo: "false",
      }),
    }),
  );
  assert.equal(badRes.status, 400);
});

test("Navbar labels /recursos as 'Guía para pacientes' and Privacidad omits RUT", () => {
  const navbar = fs.readFileSync("src/components/Navbar.tsx", "utf8");
  assert.ok(navbar.includes("label: 'Guía para pacientes', path: '/recursos'"));
  assert.ok(!navbar.includes("label: 'Recursos', path: '/recursos'"));

  const privacidad = fs.readFileSync("src/app/(legal)/privacidad/page.tsx", "utf8");
  assert.ok(!/\bRUT\b/.test(privacidad));
  assert.ok(privacidad.includes("CLINIC.supportEmail"));
});

test("AdminTour covers all 9 intranet sections cleanly and all spotlight targets exist in admin/page.tsx", () => {
  const tour = fs.readFileSync("src/components/admin/AdminTour.tsx", "utf8");
  const adminPage = fs.readFileSync("src/app/admin/page.tsx", "utf8");
  for (const section of [
    "resumen",
    "orientaciones",
    "disponibilidad",
    "derivaciones",
    "contenidos",
    "faq",
    "recursos",
    "testimonios",
    "integraciones",
  ]) {
    assert.ok(tour.includes(`section: '${section}'`), `AdminTour should cover section ${section}`);
  }
  const targets = [...tour.matchAll(/target:\s*'\[data-tour="([^"]+)"\]'/g)].map((m) => m[1]);
  assert.ok(targets.length >= 10, "AdminTour should target concrete UI landmarks");
  for (const landmark of new Set(targets)) {
    assert.ok(
      adminPage.includes(`data-tour="${landmark}"`),
      `Missing data-tour="${landmark}" in src/app/admin/page.tsx`,
    );
  }
  // Evita que next/dynamic suspenda al fallback global "Cargando tu espacio CADO…"
  assert.ok(adminPage.includes("loading: SectionLoadingSkeleton"));
});

test("computeTourCardLayout keeps Tour navigation buttons 100% inside viewport across mobile, tablet, laptop, and desktop", () => {
  const { computeTourCardLayout } = loadTs("src/components/admin/AdminTour.tsx");
  const viewports = [
    { width: 360, height: 640 },
    { width: 390, height: 844 },
    { width: 768, height: 1024 },
    { width: 1092, height: 614 }, // Laptop Windows 125% zoom
    { width: 1366, height: 768 },
    { width: 1920, height: 1080 },
  ];
  const boxes = [
    null,
    { top: 12, left: 12, width: 260, height: 500 }, // sidebar
    { top: 12, left: 600, width: 320, height: 60 }, // top-right bar
    { top: 120, left: 300, width: 900, height: 520 }, // large content panel
    { top: 400, left: 100, width: 600, height: 300 }, // low box with little bottom space
  ];
  for (const vp of viewports) {
    for (const b of boxes) {
      for (const placement of ["right", "left", "bottom", "top"]) {
        const layout = computeTourCardLayout(vp, b, 380, placement);
        assert.ok(layout.left >= 8, `left clipped on ${vp.width}x${vp.height}`);
        assert.ok(layout.left + layout.width <= vp.width - 8, `right clipped on ${vp.width}x${vp.height}`);
        assert.ok(layout.top >= 8, `top clipped on ${vp.width}x${vp.height}`);
        assert.ok(layout.top + layout.maxHeight <= vp.height - 8, `bottom buttons clipped on ${vp.width}x${vp.height}`);
        assert.ok(layout.maxHeight >= 200, `card too small on ${vp.width}x${vp.height}`);
      }
    }
  }
});

test("Testimonials accept PNG/GIF/TIFF/WebP/AVIF and compress main asset + variants to WebP", async () => {
  const { default: sharp } = await import("sharp");
  const mod = loadTs("src/lib/testimonials.ts");
  const gifBuf = await sharp({ create: { width: 120, height: 80, channels: 3, background: "#a14b92" } }).gif().toBuffer();
  const tiffBuf = await sharp({ create: { width: 120, height: 80, channels: 3, background: "#513d49" } }).tiff().toBuffer();
  assert.equal(mod.testimonialImageType(gifBuf)?.mime, "image/gif");
  assert.equal(mod.testimonialImageType(tiffBuf)?.mime, "image/tiff");
  assert.equal(mod.MAX_TESTIMONIAL_BYTES, 5 * 1024 * 1024);

  const blogImgMod = loadTs("src/lib/blog-images.ts");
  assert.equal(blogImgMod.detectBlogImageType(gifBuf)?.mime, "image/gif");
  assert.equal(blogImgMod.detectBlogImageType(tiffBuf)?.mime, "image/tiff");
  assert.equal(blogImgMod.MAX_BLOG_IMAGE_BYTES, 5 * 1024 * 1024);

  const stored = new Map();
  let inserted = null;
  const db = database((call) => {
    if (call.table === "testimonios" && call.operation === "insert") {
      inserted = call.payload;
      return { data: { ...call.payload, created_at: new Date().toISOString() }, error: null };
    }
    return { data: [], error: null };
  });
  db.storage = {
    from: () => ({
      upload: async (path, body, opts) => {
        stored.set(path, { body: Buffer.from(body), contentType: opts?.contentType });
        return { error: null };
      },
      remove: async () => ({ error: null }),
    }),
  };
  const realAuth = loadTs("src/lib/doctor-auth.ts");
  const route = loadTs(
    "src/app/api/testimonios/route.ts",
    {
      "@/lib/server-db": { getServerDatabase: () => db },
      "@/lib/doctor-auth": { ...realAuth, requireDoctor: async () => ({ doctor: { id: "11111111-1111-4111-8111-111111111111" } }) },
    },
    {},
    { File },
  );

  const form = new FormData();
  form.set("imagen", new File([gifBuf], "captura.gif", { type: "image/gif" }));
  form.set("titulo", "Reseña de paciente feliz");
  form.set("texto_alternativo", "Excelente atención clínica, me sentí muy tranquilo durante todo el procedimiento.");
  form.set("source_url", "https://share.google/SSCXxrZCIlUmu1tmX");
  form.set("publicar_ahora", "true");

  const res = await route.POST(new NextRequest("https://cado.example/api/testimonios", { method: "POST", body: form }));
  assert.equal(res.status, 201);
  const body = await res.json();
  assert.equal(body.ok, true);
  assert.equal(inserted.content_type, "image/webp");
  assert.equal(inserted.publicado, true);
  assert.ok(inserted.object_path.endsWith(".webp"));
  assert.equal(stored.size, 5);
  for (const [, entry] of stored) {
    assert.equal(entry.contentType, "image/webp");
  }
});

test("Admin autosave isolates drafts per doctor and kind, expires old drafts, and clears cleanly", () => {
  const store = new Map();
  const mockWindow = {
    localStorage: {
      getItem: (k) => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => store.set(k, String(v)),
      removeItem: (k) => store.delete(k),
    },
  };
  const autosave = loadTs("src/lib/admin-autosave.ts", {}, {}, { window: mockWindow });

  const guideDraft = autosave.writeAutosaveDraft("doc-a", "guide", {
    guideId: null,
    titulo: "Cuidados post endodoncia",
    categoria: "Postoperatorio",
    descripcion: "Indicaciones clave",
    sections: [{ heading: "1. Primeras horas", pointsText: "No masticar del lado tratado." }],
  });
  assert.ok(guideDraft?.savedAt);
  assert.equal(autosave.readAutosaveDraft("doc-a", "guide")?.titulo, "Cuidados post endodoncia");
  // Aislamiento por profesional y por tipo
  assert.equal(autosave.readAutosaveDraft("doc-b", "guide"), null);
  assert.equal(autosave.readAutosaveDraft("doc-a", "blog"), null);

  // Borrador vencido (> 7 días) se limpia automáticamente
  const expiredKey = autosave.autosaveKey("doc-a", "faq");
  store.set(
    expiredKey,
    JSON.stringify({
      editingId: null,
      categoria: "miedo",
      pregunta: "Vieja",
      respuesta: "Respuesta antigua",
      orden: 1,
      activo: true,
      savedAt: "2020-01-01T00:00:00.000Z",
    }),
  );
  assert.equal(autosave.readAutosaveDraft("doc-a", "faq"), null);
  assert.equal(store.has(expiredKey), false);

  autosave.clearAutosaveDraft("doc-a", "guide");
  assert.equal(autosave.readAutosaveDraft("doc-a", "guide"), null);
});
