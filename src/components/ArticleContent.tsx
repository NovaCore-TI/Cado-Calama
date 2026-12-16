import { ArticleBody } from './ArticleBody';
import { safeBlogImageUrl } from '@/lib/blog-images';

export function ArticleContent({ title, category, excerpt, author, readTime, content, coverImage, coverAlt, heading = 'h1', headingId }: {
  title: string;
  category: string;
  excerpt: string;
  author: string;
  readTime: string;
  content: string;
  coverImage?: string;
  coverAlt?: string;
  heading?: 'h1' | 'h2';
  headingId?: string;
}) {
  const Heading = heading;
  const safeCover = safeBlogImageUrl(coverImage);
  return <>
    <header className="space-y-4 border-b border-[#E2E7E7] pb-8">
      <p className="section-eyebrow">{category}</p>
      <Heading id={headingId} className="font-title text-4xl font-semibold leading-[1.1] tracking-[-0.015em] text-[#513D49] sm:text-5xl">
        {title}
      </Heading>
      {excerpt && <p className="text-base leading-8 text-[#5C4E57]">{excerpt}</p>}
      <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#8A3D7D]">
        {[author, readTime].filter(Boolean).join(' · ')}
      </p>
      {safeCover && (
        <figure className="pt-3">
          <div className="rounded-[2rem] border border-[#E2E7E7] bg-[#F6F8F8] p-2.5">
            <img
              src={safeCover}
              alt={coverAlt || title}
              width={1280}
              height={720}
              className="max-h-[440px] w-full rounded-[1.4rem] object-cover"
            />
          </div>
          {coverAlt && <figcaption className="mt-2.5 text-xs text-[#5C4E57]">{coverAlt}</figcaption>}
        </figure>
      )}
    </header>
    <div className="py-10 text-base leading-8"><ArticleBody content={content} /></div>
  </>;
}
