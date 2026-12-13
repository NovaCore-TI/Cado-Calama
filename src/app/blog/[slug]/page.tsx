import { Breadcrumbs } from '@/components/Breadcrumbs';
import { publicMetadata } from '@/lib/seo';
import { ArticleContent } from "@/components/ArticleContent";
import { LiveArticleRefresh } from '@/components/LiveArticleRefresh';
import { ArrowRight } from 'lucide-react';
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getPublishedArticle } from "@/lib/articles";
import { SITE_URL, serializeStructuredData } from "@/lib/site";
export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const article = await getPublishedArticle(slug);
  if (!article)
    return {
      title: "Artículo no encontrado",
      robots: { index: false, follow: false },
    };
  return publicMetadata({
    path: '/blog/' + article.slug,
    title: article.titulo,
    description: article.resumen?.trim() || article.titulo,
    article: { publishedTime: article.published_at || undefined, author: article.autor_nombre },
  });
}
export default async function ArticlePage({ params }: Props) {
  const { slug } = await params;
  const article = await getPublishedArticle(slug);
  if (!article) notFound();
  const medical = {
    "@context": "https://schema.org",
    "@type": "MedicalWebPage",
    name: article.titulo,
    description: article.resumen,
    url: SITE_URL + "/blog/" + article.slug,
    datePublished: article.published_at,
  };
  return (
    <div className="cado-dental-canvas text-[#513D49]">
      <div className="border-b border-[#E2E7E7]/70 bg-[#F6F8F8]">
        <Breadcrumbs
          siteUrl={SITE_URL}
          className="mx-auto max-w-4xl px-6 py-3 sm:px-8"
          items={[
            { href: '/blog', label: 'Blog' },
            { href: '/blog/' + article.slug, label: article.titulo },
          ]}
        />
      </div>

      <article className="mx-auto max-w-4xl px-6 py-12 sm:px-8 sm:py-16">
        <LiveArticleRefresh />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeStructuredData(medical) }}
        />
        <ArticleContent
          title={article.titulo}
          category={article.categoria}
          excerpt={article.resumen}
          author={article.autor_nombre}
          readTime={article.tiempo_lectura}
          content={article.cuerpo}
          coverImage={article.imagen_portada || undefined}
          coverAlt={article.imagen_alt || undefined}
        />

        {/* Tarjeta editorial de cierre */}
        <aside className="mt-10 rounded-[2rem] border border-[#A14B92]/20 bg-[#F8EFF6] p-7 sm:p-9">
          <div className="flex flex-col items-start justify-between gap-5 sm:flex-row sm:items-center">
            <div className="max-w-lg space-y-2">
              <p className="font-script text-2xl text-[#A14B92]">¿Te quedó alguna inquietud?</p>
              <h2 className="font-title text-3xl font-semibold text-[#513D49]">
                Conversa con nuestro equipo antes de acudir
              </h2>
              <p className="text-sm leading-7 text-[#5C4E57]">
                Puedes completar la Encuesta TES y coordinar una Sesión de Acercamiento Virtual de 15 minutos desde casa.
              </p>
            </div>
            <Link
              href="/agendar"
              className="btn-cado-primary material-button shrink-0 text-sm font-semibold"
            >
              <span>Agendar una orientación</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </aside>
      </article>
    </div>
  );
}
