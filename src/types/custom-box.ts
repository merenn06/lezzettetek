export type CustomBoxSizeId = 'jar_3' | 'jar_6' | 'jar_12';

export type CustomBoxSizeConfig = {
  id: CustomBoxSizeId;
  capacity: number;
  discountPercent: number;
  isEnabled: boolean;
  sortOrder: number;
  label: string;
};

export type CustomBoxSettings = {
  isEnabled: boolean;
  sizes: CustomBoxSizeConfig[];
};

export type CustomBoxCatalogSection = 'jar' | 'fresh_artichoke';

export type CustomBoxCatalogProduct = {
  /** custom_box_products.id — sipariş/sepet kimliği */
  id: string;
  sourceProductId: string;
  displayName: string;
  gramaj: string | null;
  /** Tekli perakende referans (products.price) */
  retailPrice: number | null;
  /** Boyuta göre kavanoz birim fiyatları — tanımsız boyutta satın alınamaz */
  priceByCapacity: {
    3: number | null;
    6: number | null;
    12: number | null;
  };
  /** true: tier kolonları DB'de; NULL tier için legacy unit_jar_price kullanılmaz */
  tierColumnsPresent?: boolean;
  /**
   * @deprecated Taze enginar tek fiyat; kavanozlarda priceByCapacity kullanın.
   * Seçili boyuta göre türetilmiş birim fiyat vitrinde doldurulabilir.
   */
  unitJarPrice: number | null;
  targetNetAmount: number | null;
  imageUrl: string | null;
  secondaryImageUrl?: string | null;
  allowedCapacities: number[];
  sortOrder: number;
  catalogSection: CustomBoxCatalogSection;
  /** false: kutu kavanoz kapasitesine dahil edilmez (taze enginar paketleri) */
  countsTowardBoxCapacity: boolean;
  /** products.slug — taze enginar sepet satırı için */
  sourceProductSlug?: string | null;
  /** products.stock — sepet stok gösterimi */
  sourceProductStock?: number | null;
};

export type CustomBoxStorefrontCatalog = {
  jarProducts: CustomBoxCatalogProduct[];
  freshArtichokeProducts: CustomBoxCatalogProduct[];
};

export type CustomBoxAddonLine = {
  boxProductId: string;
  /** products.id — sepet birleştirme */
  sourceProductId?: string;
  displayName: string;
  gramaj: string | null;
  imageUrl: string | null;
  unitJarPrice: number;
  quantity: number;
};

export type CustomBoxLineSelection = {
  boxProductId: string;
  quantity: number;
};

export type CustomBoxBuilderState = {
  sizeId: CustomBoxSizeId;
  lines: Record<string, number>;
};

export type StoredCustomBox = {
  id: string;
  sizeId: CustomBoxSizeId;
  capacity: number;
  label: string;
  discountPercent: number;
  lines: Array<{
    boxProductId: string;
    /** products.id — Meta/GA4 katalog ID (Purchase ile tutarlı) */
    sourceProductId?: string | null;
    displayName: string;
    gramaj: string | null;
    imageUrl: string | null;
    unitJarPrice: number;
    quantity: number;
  }>;
  subtotalBeforeDiscount: number;
  discountAmount: number;
  finalPrice: number;
  /** Kutu kapasitesine dahil olmayan taze enginar vb. ek satırlar */
  addonLines?: CustomBoxAddonLine[];
};

export type CustomBoxOrderPayload = {
  sizeId: CustomBoxSizeId;
  lines: CustomBoxLineSelection[];
};