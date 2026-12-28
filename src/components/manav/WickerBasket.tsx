import { DEFAULT_SWATCH_COLOR } from '@/lib/manav/market-product';

type Shape = 'round' | 'long';
type Arrangement = { rows: number[]; shape: Shape };

const DEFAULT_ARRANGEMENT: Arrangement = { rows: [3, 2], shape: 'round' };
const SMALL: Arrangement = { rows: [3, 3, 2], shape: 'round' };
const BIG: Arrangement = { rows: [2, 2], shape: 'round' };
const LONG: Arrangement = { rows: [4], shape: 'long' };

/** Sepetteki şekil sayısı ve dizilişi. Listede olmayan ürün 5 yuvarlak (3+2) alır. */
const ARRANGEMENTS: Record<string, Arrangement> = {
  limon: SMALL,
  kivi: SMALL,
  kestane: SMALL,
  ceviz: SMALL,
  'kastamonu-sarimsak': SMALL,
  ananas: BIG,
  avokado: BIG,
  'mor-lahana': BIG,
  'muz-ithal': LONG,
  'muz-yerli': LONG,
  'sivri-biber': LONG,
  salatalik: LONG,
  kabak: LONG,
  patlican: LONG,
  'yerli-fasulye': LONG,
  havuc: LONG,
};

type WickerBasketProps = {
  slug: string;
  color?: string | null;
  className?: string;
};

/** Üstten görünen hasır sepet. Boyutu üst öğeden gelir; ölçüler yüzdeyle verilir. */
export default function WickerBasket({ slug, color, className = '' }: WickerBasketProps) {
  const { rows, shape } = ARRANGEMENTS[slug] ?? DEFAULT_ARRANGEMENT;
  const fill = color || DEFAULT_SWATCH_COLOR;
  const width = shape === 'long' ? 11 : rows.length > 2 ? 17 : rows[0] === 2 ? 26 : 20;
  const height = shape === 'long' ? 34 : rows.length > 2 ? 15 : rows[0] === 2 ? 25 : 17;

  return (
    <div
      aria-hidden
      className={`relative aspect-square w-full rounded-full ${className}`}
      style={{ background: '#A8733B', boxShadow: 'inset 0 -3px 6px rgba(80,45,15,0.35)' }}
    >
      <div
        className="absolute inset-[7%] rounded-full"
        style={{
          background:
            'radial-gradient(circle, rgba(110,69,32,0.28) 0%, rgba(110,69,32,0) 62%), repeating-conic-gradient(#CC9C5C 0deg 10deg, #B78546 10deg 20deg)',
          boxShadow: 'inset 0 2px 7px rgba(80,45,15,0.45)',
        }}
      />
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-[3%]">
        {rows.map((count, rowIndex) => (
          <div
            key={rowIndex}
            className="flex w-full items-center justify-center gap-[3%]"
            style={{ height: `${height}%` }}
          >
            {Array.from({ length: count }, (_, i) => (
              <span
                key={i}
                className="block h-full"
                style={{
                  width: `${width}%`,
                  background: fill,
                  borderRadius: shape === 'long' ? '50%' : '46% 54% 50% 50%',
                  transform: shape === 'long' ? `rotate(${(i - 1.5) * 3}deg)` : 'rotate(-8deg)',
                  boxShadow:
                    'inset -2px -3px 4px rgba(0,0,0,0.22), inset 2px 2px 3px rgba(255,255,255,0.28), 0 2px 3px rgba(60,35,10,0.35)',
                }}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
