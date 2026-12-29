import type { RightRibbonLabel } from '@/lib/products/wood-fired-product';

/**
 * Görsel alanının sağ üst köşesinde 45° bordo-kırmızı kuşak
 * ("ODUN ATEŞİNDE" veya "İLAVE ŞEKER İÇERMEZ").
 * Sol üstteki CityRibbon ile aynı geometri ve tasarım dilini kullanır.
 */
export default function WoodFiredRibbon({
  label = 'ODUN ATEŞİNDE',
}: {
  label?: RightRibbonLabel;
}) {
  if (label === 'İLAVE ŞEKER İÇERMEZ') {
    return (
      <span className="pointer-events-none absolute right-[-3.5%] top-[-3.5%] z-10 block aspect-square w-[35.5%] overflow-hidden text-[5.5px] supports-[width:1cqw]:text-[min(3.3cqw,9.5px)]">
        <span className="absolute right-[calc(50%-0.566em)] top-[calc(50%-0.566em)] flex h-[2.45em] w-[170%] translate-x-1/2 -translate-y-1/2 rotate-45 flex-col items-center justify-center bg-[#A32622] text-center font-sans font-bold leading-[1.05] tracking-[-0.01em] text-white">
          <span>İLAVE ŞEKER</span>
          <span>İÇERMEZ</span>
        </span>
      </span>
    );
  }

  return (
    <span className="pointer-events-none absolute right-[-3.5%] top-[-3.5%] z-10 block aspect-square w-[35.5%] overflow-hidden text-[6.5px] supports-[width:1cqw]:text-[min(4.1cqw,11px)]">
      <span className="absolute right-[calc(50%-0.566em)] top-[calc(50%-0.566em)] flex h-[1.85em] w-[170%] translate-x-1/2 -translate-y-1/2 rotate-45 items-center justify-center whitespace-nowrap bg-[#A32622] font-sans font-bold leading-none tracking-[-0.01em] text-white">
        {label}
      </span>
    </span>
  );
}
