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

test("AdminTour covers all 9 intranet sections cleanly", () => {
  const tour = fs.readFileSync("src/components/admin/AdminTour.tsx", "utf8");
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
});
