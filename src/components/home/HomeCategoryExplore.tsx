import Image from 'next/image';
import Link from 'next/link';
import type { HomeCategoryCard } from '@/lib/home/fetch-home-catalog';

type HomeCategoryExploreProps = {
  categories: HomeCategoryCard[];
};

export default function HomeCategoryExplore({ categories }: HomeCategoryExploreProps) {
  if (categories.length === 0) return null;

  return (
    <section aria-labelledby="home-categories-heading" className="py-8 md:py-10">
      <div className="mb-5 flex items-end justify-between gap-4 md:mb-6">
        <h2
          id="home-categories-heading"
          className="font-playfair text-xl font-semibold text-[#242424] md:text-2xl"
        >
          Kategorilerimizi Keşfedin
        </h2>
        <Link
          href="/urunlerimiz"
          className="shrink-0 text-sm font-semibold text-[#35452E] underline decoration-[#35452E]/30 underline-offset-2"
        >
          Tümü
        </Link>
      </div>

      <ul className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
        {categories.map((cat) => (
          <li key={cat.slug} className="min-w-0">
            <Link
              href={`/urunlerimiz?kategori=${encodeURIComponent(cat.slug)}`}
              className="group flex h-full flex-col transition-opacity hover:opacity-90"
            >
              <div className="relative aspect-square w-full overflow-hidden rounded-[6px]">
                <Image
                  src={cat.imageUrl!}
                  alt=""
                  fill
                  className="object-cover"
                  sizes="(max-width: 768px) 50vw, (max-width: 1280px) 33vw, 16vw"
                />
              </div>
              <p className="mt-2 line-clamp-2 min-h-[2.5rem] text-center text-base font-semibold leading-snug text-[#242424]">
                {cat.name}
              </p>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}