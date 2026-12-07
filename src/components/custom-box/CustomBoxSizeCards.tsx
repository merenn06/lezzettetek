'use client';

import type { CustomBoxSizeConfig, CustomBoxSizeId } from '@/types/custom-box';
import JarSilhouetteIcon from './JarSilhouetteIcon';
import { getBoxSizeMarketing } from '@/lib/custom-box/box-size-marketing';

type CustomBoxSizeCardsProps = {
  sizes: CustomBoxSizeConfig[];
  selectedId: CustomBoxSizeId | null;
  onSelect: (id: CustomBoxSizeId) => void;
};

const ICON_AREA_CLASS =
  'flex h-[72px] w-full shrink-0 items-end justify-center overflow-hidden pb-1';

function JarIconGrid({ capacity, selected }: { capacity: number; selected: boolean }) {
  const renderIcon = (index: number) => (
    <JarSilhouetteIcon key={index} filled={selected} size="sm" />
  );

  if (capacity >= 12) {
    return (
      <div className="flex w-full max-w-[11.5rem] flex-col items-center justify-end gap-1">
        <div className="flex w-full justify-center gap-1">{Array.from({ length: 6 }, (_, i) => renderIcon(i))}</div>
        <div className="flex w-full justify-center gap-1">{Array.from({ length: 6 }, (_, i) => renderIcon(i + 6))}</div>
      </div>
    );
  }

  return (
    <div className="flex max-w-full flex-wrap items-end justify-center gap-1">
      {Array.from({ length: capacity }, (_, i) => renderIcon(i))}
    </div>
  );
}

export default function CustomBoxSizeCards({
  sizes,
  selectedId,
  onSelect,
}: CustomBoxSizeCardsProps) {
  return (
    <div className="grid gap-3 sm:grid-cols-3 sm:items-stretch sm:gap-4">
      {sizes.map((size) => {
        const selected = size.id === selectedId;
        const marketing = getBoxSizeMarketing(size.capacity);

        return (
          <button
            key={size.id}
            type="button"
            onClick={() => onSelect(size.id)}
            className={`relative flex h-full min-h-[220px] min-w-0 flex-col rounded-lg border-2 p-4 text-left transition-colors md:min-h-[240px] md:p-5 ${
              selected
                ? 'border-[#35452E] bg-[#F7F3E8]'
                : 'border-[#E8E2D8] bg-white hover:border-[#35452E]/35 hover:bg-[#FAFAF8]'
            }`}
          >
            {marketing.topBadge ? (
              <span className="absolute right-3 top-3 rounded-full bg-[#35452E] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white md:text-[11px]">
                {marketing.topBadge}
              </span>
            ) : null}

            <div className={ICON_AREA_CLASS}>
              <JarIconGrid capacity={size.capacity} selected={selected} />
            </div>

            <p className="mt-2 text-lg font-bold leading-tight text-[#242424] md:text-xl">
              {marketing.familyName}
            </p>
            <p className="text-base font-semibold text-[#35452E]">{marketing.jarTitle}</p>
            <p className="mt-2 min-h-[2.75rem] flex-1 text-sm font-medium leading-snug text-[#242424]/80">
              {marketing.subtitle}
            </p>
          </button>
        );
      })}
    </div>
  );
}