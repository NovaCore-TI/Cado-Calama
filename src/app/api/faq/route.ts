import { NextRequest, NextResponse } from 'next/server';
import { getPublicFaqs } from '@/lib/faqs';
import { AccessError, accessFailure, privateJson, requireDoctor } from '@/lib/doctor-auth';
import { readJsonBody } from '@/lib/request-body';
import { getServerDatabase } from '@/lib/server-db';
import { matchesSearchTerms } from '@/lib/text-search';

export const dynamic = 'force-dynamic';

const FAQ_CATEGORIES = new Set(['miedo', 'vespertino', 'dentalink', 'procedimientos']);
const FAQ_ADMIN_FIELDS = 'id,categoria,pregunta,respuesta,orden,activo,created_at';

function validateFaqPayload(body: Record<string, unknown>, partial = false) {
  const categoria = typeof body.categoria === 'string' ? body.categoria.trim().toLowerCase() : '';
  const pregunta = typeof body.pregunta === 'string' ? body.pregunta.trim() : '';
  const respuesta = typeof body.respuesta === 'string' ? body.respuesta.trim() : '';

  if (!FAQ_CATEGORIES.has(categoria)) {
    throw new AccessError(400, 'Categoría de pregunta frecuente no válida.');
  }
  if (pregunta.length < 5 || pregunta.length > 300) {
    throw new AccessError(400, 'La pregunta debe tener entre 5 y 300 caracteres.');
  }
  if (respuesta.length < 10 || respuesta.length > 2000) {
    throw new AccessError(400, 'La respuesta debe tener entre 10 y 2000 caracteres.');
  }

  const result: {
    categoria: string;
    pregunta: string;
    respuesta: string;
    orden?: number;
    activo?: boolean;
  } = { categoria, pregunta, respuesta };

  if (!partial || body.orden !== undefined) {
    const ordenRaw = body.orden === undefined ? 0 : Number(body.orden);
    if (!Number.isInteger(ordenRaw) || ordenRaw < 0 || ordenRaw > 999) {
      throw new AccessError(400, 'El orden debe ser un número entero entre 0 y 999.');
    }
    result.orden = ordenRaw;
  }

  if (!partial || body.activo !== undefined) {
    if (body.activo !== undefined && typeof body.activo !== 'boolean') {
      throw new AccessError(400, 'El estado de visibilidad debe ser booleano.');
    }
    result.activo = body.activo === undefined ? true : body.activo;
  }

  return result;
}

function parseFaqId(value: unknown): number {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) {
    throw new AccessError(400, 'Identificador de pregunta inválido.');
  }
  return id;
}

export async function GET(request: NextRequest) {
  try {
    if (request.nextUrl.searchParams.get('admin') === '1') {
      await requireDoctor(request);
      const { data, error } = await getServerDatabase()
        .from('preguntas_frecuentes')
        .select(FAQ_ADMIN_FIELDS)
        .order('orden', { ascending: true })
        .order('id', { ascending: true })
        .limit(200);
      if (error) throw new AccessError(503, 'No se pudieron cargar las preguntas frecuentes.');
      return privateJson({ ok: true, data: data || [], count: data?.length || 0 });
    }
    const q = request.nextUrl.searchParams.get('q') || '';
    const category = (request.nextUrl.searchParams.get('category') || 'todas').toLowerCase().trim();
    const { items, source } = await getPublicFaqs();
    const data = items.filter(
      (item) =>
        (category === 'todas' || item.category === category) &&
        matchesSearchTerms([item.q, item.a], q),
    );
    return NextResponse.json({ ok: true, source, count: data.length, data });
  } catch (error) {
    return accessFailure(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    await requireDoctor(request);
    const payload = validateFaqPayload(await readJsonBody(request));
    const { data, error } = await getServerDatabase()
      .from('preguntas_frecuentes')
      .insert(payload)
      .select(FAQ_ADMIN_FIELDS)
      .single();
    if (error) throw new AccessError(503, 'No se pudo crear la pregunta frecuente.');
    return privateJson({ ok: true, data }, 201);
  } catch (error) {
    return accessFailure(error);
  }
}

export async function PATCH(request: NextRequest) {
  try {
    await requireDoctor(request);
    const body = await readJsonBody<Record<string, unknown>>(request);
    const id = parseFaqId(body.id);
    const update: Record<string, unknown> = {};
    if (
      body.categoria !== undefined ||
      body.pregunta !== undefined ||
      body.respuesta !== undefined
    ) {
      Object.assign(update, validateFaqPayload(body, true));
    } else {
      if (typeof body.activo === 'boolean') update.activo = body.activo;
      if (body.orden !== undefined) {
        const orden = Number(body.orden);
        if (!Number.isInteger(orden) || orden < 0 || orden > 999) {
          throw new AccessError(400, 'El orden debe ser un número entero entre 0 y 999.');
        }
        update.orden = orden;
      }
      if (Object.keys(update).length === 0) {
        throw new AccessError(400, 'Indica los campos a actualizar.');
      }
    }
    const { data, error } = await getServerDatabase()
      .from('preguntas_frecuentes')
      .update(update)
      .eq('id', id)
      .select(FAQ_ADMIN_FIELDS)
      .maybeSingle();
    if (error) throw new AccessError(503, 'No se pudo actualizar la pregunta frecuente.');
    if (!data) throw new AccessError(404, 'Pregunta frecuente no encontrada.');
    return privateJson({ ok: true, data });
  } catch (error) {
    return accessFailure(error);
  }
}

export async function DELETE(request: NextRequest) {
  try {
    await requireDoctor(request);
    const body = await readJsonBody<{ id?: unknown }>(request);
    const id = parseFaqId(body.id);
    const { data, error } = await getServerDatabase()
      .from('preguntas_frecuentes')
      .delete()
      .eq('id', id)
      .select('id')
      .maybeSingle();
    if (error) throw new AccessError(503, 'No se pudo eliminar la pregunta frecuente.');
    if (!data) throw new AccessError(404, 'Pregunta frecuente no encontrada.');
    return privateJson({ ok: true });
  } catch (error) {
    return accessFailure(error);
  }
}
