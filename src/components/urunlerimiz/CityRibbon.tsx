import type { ProductCity } from '@/lib/products/product-city';

/**
 * Görsel alanının sol üst köşesinde 45° şehir kuşağı.
 * Üst öğe `relative` ve `[container-type:inline-size]` olmalı; ölçüler kart genişliğiyle orantılıdır.
 * İç kenar, en geniş kavanozun köşesine değmeyecek şekilde ayarlı.
 */
export default function CityRibbon({ city }: { city: ProductCity }) {
  return (
    <span className="pointer-events-none absolute left-[-3.5%] top-[-3.5%] z-10 block aspect-square w-[35.5%] overflow-hidden text-[8px] supports-[width:1cqw]:text-[min(5.4cqw,14px)]">
      <span className="absolute left-[calc(50%-0.566em)] top-[calc(50%-0.566em)] flex h-[1.6em] w-[170%] -translate-x-1/2 -translate-y-1/2 -rotate-45 items-center justify-center whitespace-nowrap bg-[#34452E] font-sans font-bold leading-none text-white">
        {city}
      </span>
    </span>
  );
}
