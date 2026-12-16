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

      <article className="cado-flow-enter mx-auto max-w-4xl px-6 py-12 sm:px-8 sm:py-16">
        <LiveArticleRefresh />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeStructuredData(medical) }}
        />
        <div className="material-card rounded-[2.2rem] bg-white/95 p-6 backdrop-blur-sm sm:p-10">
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
        </div>

        {/* Tarjeta editorial de cierre */}
        <aside className="cado-purple-band relative mt-10 overflow-hidden rounded-[2.2rem] p-7 text-white shadow-[0_24px_60px_-28px_rgba(161,75,146,0.52)] sm:p-9">
          <div className="flex flex-col items-start justify-between gap-5 sm:flex-row sm:items-center">
            <div className="max-w-lg space-y-2">
              <p className="font-script text-2xl text-[#F8EFF6]">¿Te quedó alguna inquietud?</p>
              <h2 className="font-title text-3xl font-semibold text-white">
                Conversa con el Dr. Javier Beiza antes de acudir
              </h2>
              <p className="text-sm leading-7 text-white/90">
                Si sientes temor al dentista, puedes completar la Encuesta TES y coordinar una Sesión de Acercamiento Virtual de 15 minutos desde casa.
              </p>
            </div>
            <Link
              href="/agendar"
              className="material-button shrink-0 bg-white text-sm font-semibold text-[#8A3D7D] shadow-md transition hover:bg-[#F8EFF6]"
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
