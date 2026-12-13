import { publicMetadata } from '@/lib/seo';
import BlogListing from '@/components/BlogListing';
import type { BlogPost } from '@/context/CadoContext';
import { supabase } from '@/lib/supabase';

export const metadata = publicMetadata({
  path: '/blog',
  title: 'Blog de salud oral',
  description: 'Artículos educativos de salud oral revisados por CADO Odontología.',
});

export const dynamic = 'force-dynamic';

export default async function BlogPage() {
  const { data, error } = await supabase.from('articulos_blog')
    .select('id,titulo,slug,resumen,cuerpo,categoria,autor_nombre,tiempo_lectura,published_at,imagen_portada,imagen_alt')
    .eq('publicado', true).order('published_at', { ascending: false }).order('id', { ascending: false }).limit(200);
  const posts: BlogPost[] = error ? [] : (data || []).map(row => ({
    id: row.id, title: row.titulo, slug: row.slug, excerpt: row.resumen, content: row.cuerpo,
    category: row.categoria, author: row.autor_nombre, readTime: row.tiempo_lectura,
    date: row.published_at || '', published: true,
    coverImage: row.imagen_portada || undefined,
    coverAlt: row.imagen_alt || undefined,
  }));
  return <BlogListing initialPosts={posts} />;
}
