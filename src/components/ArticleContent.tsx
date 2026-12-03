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
    <header className="space-y-4 border-b pb-8">
      <p className="section-eyebrow">{category}</p>
      <Heading id={headingId} className="font-title text-4xl sm:text-5xl">{title}</Heading>
      {excerpt && <p>{excerpt}</p>}
      <p className="text-sm">{[author, readTime].filter(Boolean).join(' · ')}</p>
      {safeCover && (
        <figure className="pt-2">
          <img
            src={safeCover}
            alt={coverAlt || title}
            width={1280}
            height={720}
            className="max-h-[440px] w-full rounded-3xl border border-[#E2E7E7] object-cover"
          />
          {coverAlt && <figcaption className="mt-2 text-xs text-[#766C75]">{coverAlt}</figcaption>}
        </figure>
      )}
    </header>
    <div className="py-10 leading-8"><ArticleBody content={content} /></div>
  </>;
}
