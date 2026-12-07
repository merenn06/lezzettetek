import type { CustomBoxSettings } from '@/types/custom-box';

/** DB yok veya migration uygulanmamışsa — sistem kapalı. */
export const DEFAULT_CUSTOM_BOX_SETTINGS: CustomBoxSettings = {
  isEnabled: false,
  sizes: [
    {
      id: 'jar_3',
      capacity: 3,
      discountPercent: 0,
      isEnabled: true,
      sortOrder: 1,
      label: '3 Kavanozluk Kutu',
    },
    {
      id: 'jar_6',
      capacity: 6,
      discountPercent: 0,
      isEnabled: true,
      sortOrder: 2,
      label: '6 Kavanozluk Kutu',
    },
    {
      id: 'jar_12',
      capacity: 12,
      discountPercent: 0,
      isEnabled: true,
      sortOrder: 3,
      label: '12 Kavanozluk Kutu',
    },
  ],
};

export const CUSTOM_BOX_PLACEHOLDER_PRODUCT_ID =
  'f8e3c2b1-4a5d-6e7f-8a9b-0c1d2e3f4a5b';