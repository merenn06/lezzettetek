import type { CustomBoxSettings } from '@/types/custom-box';
import { getCustomBoxSizeCartLabel } from './box-size-marketing';

/** Yerel önizleme — üretimde asla aktif olmaz. Gerçek sipariş/ödeme yok. */
export function isCustomBoxLocalPreview(): boolean {
  if (process.env.NODE_ENV === 'production') return false;
  return (
    process.env.CUSTOM_BOX_LOCAL_PREVIEW === '1' ||
    process.env.NEXT_PUBLIC_CUSTOM_BOX_LOCAL_PREVIEW === '1'
  );
}

export const PREVIEW_BOX_SETTINGS: CustomBoxSettings = {
  isEnabled: true,
  sizes: [
    {
      id: 'jar_3',
      capacity: 3,
      discountPercent: 0,
      isEnabled: true,
      sortOrder: 1,
      label: getCustomBoxSizeCartLabel(3),
    },
    {
      id: 'jar_6',
      capacity: 6,
      discountPercent: 0,
      isEnabled: true,
      sortOrder: 2,
      label: getCustomBoxSizeCartLabel(6),
    },
    {
      id: 'jar_12',
      capacity: 12,
      discountPercent: 0,
      isEnabled: true,
      sortOrder: 3,
      label: getCustomBoxSizeCartLabel(12),
    },
  ],
};