# Esquema y Migraciones de Supabase — CADO Odontología

`supabase/migrations/` es la **única fuente de verdad** del esquema PostgreSQL, políticas RLS, triggers Realtime y funciones RPC del proyecto.

## Flujo de trabajo

1. Todo cambio de base de datos debe agregarse como una nueva migración timestamped e idempotente en `supabase/migrations/<YYYYMMDDHHMMSS>_<descripcion>.sql`.
2. Las pruebas locales (`npm test`) ejecutan la cadena completa de migraciones en PGlite y el workflow de CI (`.github/workflows/booking-concurrency.yml`) la valida sobre PostgreSQL 17 limpio.
3. Para desplegar en el proyecto Supabase remoto:
   ```bash
   supabase db push
   ```
4. Verificar salud posterior al despliegue mediante `GET /api/health` (`public.cado_readiness()`).
