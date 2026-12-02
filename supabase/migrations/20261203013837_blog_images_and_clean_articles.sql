-- Add cover image metadata to public.articulos_blog, create private compressed WebP bucket,
-- clean literal "\n" sequences in seeded plain-text articles, and attach orphaned seeded articles to their author.

BEGIN;

ALTER TABLE public.articulos_blog
  ADD COLUMN IF NOT EXISTS imagen_portada text,
  ADD COLUMN IF NOT EXISTS imagen_alt text;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('cado-blog-images', 'cado-blog-images', false, 5242880, ARRAY['image/webp'])
ON CONFLICT (id) DO NOTHING;

UPDATE public.articulos_blog
SET cuerpo = replace(cuerpo, chr(92) || 'n', E'\n')
WHERE left(ltrim(cuerpo), 1) <> '{'
  AND strpos(cuerpo, chr(92) || 'n') > 0;

UPDATE public.articulos_blog a
SET autor_id = d.id
FROM public.doctores d
WHERE a.autor_id IS NULL
  AND d.activo = true
  AND lower(trim(coalesce(a.autor_nombre, ''))) = lower(trim(d.nombre));

NOTIFY pgrst, 'reload schema';

COMMIT;
