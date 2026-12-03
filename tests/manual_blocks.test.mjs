import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { loadTs } from "./helpers/load-ts.mjs";

const rules = loadTs("src/lib/booking-validation.ts");
const { standardSlotsForDate } = loadTs("src/lib/agenda-batch.ts");

test("Bloques manuales: cualquier hora en pasos de 5 minutos hasta las 23:45", () => {
  for (const time of ["00:00", "07:55", "10:05", "13:30", "19:00", "23:45"]) {
    assert.equal(rules.validSlotTime(time), true, time);
    assert.equal(rules.futureChileBookableSlot("2099-01-01", time), true, time);
  }
  for (const time of ["10:07", "23:50", "24:00", "9:05", "10:5", "10:05:00", "", null]) {
    assert.equal(rules.validSlotTime(time), false, String(time));
  }
  assert.equal(rules.futureChileBookableSlot("2000-01-01", "10:05"), false, "una fecha pasada no se acepta");
  // La semana estándar mantiene su grilla.
  assert.equal(rules.futureChileSlot("2099-01-01", "10:05"), false);
  assert.equal(rules.futureChileSlot("2099-01-01", "19:15"), true);
});

test("Dos sesiones de 15 minutos se cruzan si empiezan a menos de 15 minutos entre sí", () => {
  assert.equal(rules.slotsOverlap("10:00", "10:10"), true);
  assert.equal(rules.slotsOverlap("10:10", "10:00"), true);
  assert.equal(rules.slotsOverlap("10:00", "10:15"), false);
  assert.equal(rules.slotsOverlap("19:00", "19:15"), false, "la grilla estándar no se cruza consigo misma");
  assert.equal(rules.slotsOverlap("10:00", "10:00"), false, "la misma hora es el mismo bloque, no un cruce");
});

test("Los botones estándar no agregan horarios que se crucen con un bloque manual", () => {
  const now = new Date("2099-01-01T12:00:00Z");
  // loadTs ejecuta el módulo en otro contexto: se copia el arreglo antes de comparar.
  assert.deepEqual(
    [...standardSlotsForDate("2099-01-02", ["2099-01-02|19:05"], [], now)],
    ["2099-01-02|19:30", "2099-01-02|19:45"],
  );
  assert.deepEqual(
    [...standardSlotsForDate("2099-01-02", [], ["2099-01-02|19:40"], now)],
    ["2099-01-02|19:00", "2099-01-02|19:15"],
  );
});

test("PostgreSQL acepta bloques manuales, rechaza horas inválidas y evita sesiones que se pisan", async () => {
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
    await db.exec(`insert into auth.users values ('${userId}');
      insert into public.doctores(id,nombre,email,auth_user_id) values ('${docId}','Dr. Prueba','doc@example.invalid','${userId}');`);
    await db.exec("SET ROLE service_role");
    const block = (time, state = "Disponible", date = "2099-03-07") =>
      db.query("SELECT public.upsert_doctor_block($1,$2,$3,$4) AS b", [docId, date, time, state]);
    const code = async (promise) => { try { await promise; return "ok"; } catch (error) { return error.code; } };

    // Un sábado cualquiera, en la mañana: se acepta.
    assert.equal(await code(block("10:05")), "ok");
    // Minutos fuera de los pasos de 5 o después de las 23:45: dato inválido.
    assert.equal(await code(block("10:07")), "22023");
    assert.equal(await code(block("23:50")), "22023");
    // A menos de 15 minutos de otro bloque disponible: se cruza.
    assert.equal(await code(block("10:10")), "P0001");
    assert.equal(await code(block("09:55")), "P0001");
    // A 15 minutos o más: se acepta. Volver a habilitar la misma hora no cuenta como cruce.
    assert.equal(await code(block("10:20")), "ok");
    assert.equal(await code(block("10:05")), "ok");
    // Quitar un bloque (Bloqueado) siempre se permite.
    assert.equal(await code(block("10:20", "Bloqueado")), "ok");

    // Un paciente reserva la hora manual.
    await db.query("SELECT public.reserve_orientation('2099-03-07','10:05','Paciente Manual','pm@example.invalid','12345678','CADO-MAN',repeat('c',64))");
    // Un bloque nuevo a 10 minutos de esa cita se rechaza aunque el bloque original ya no esté libre.
    assert.equal(await code(block("10:15")), "P0001");
    assert.equal(await code(block("10:20")), "ok");
    // Reprogramar a otra hora manual habilitada funciona.
    const moved = (await db.query("SELECT public.manage_orientation('CADO-MAN',repeat('c',64),NULL,'reprogramar','2099-03-07','10:20') AS a")).rows[0].a;
    assert.equal(moved.hora, "10:20");

    // La grilla estándar sigue funcionando completa en otro día.
    for (const time of ["19:00", "19:15", "19:30", "19:45"]) assert.equal(await code(block(time, "Disponible", "2099-03-09")), "ok");
  } finally {
    await db.close();
  }
});
