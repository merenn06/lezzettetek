/** Otomatik üretilir — supabase/sql tek_lezzet_v2_* + node scripts içinden. */
export type V2ApprovedCatalogEntry = {
  sourceProductId: string;
  slug: string;
  sortOrder: number;
  physicalBoxBlocked: boolean;
  tier: {
    price3: number;
    price6: number;
    price12: number;
    targetNetAmount: number;
  } | null;
  /** Yalnızca yerel önizlemede tekli karşılaştırma (canlı products.price değişmez). */
  previewRetailPrice: number | null;
};

export const V2_APPROVED_JAR_CATALOG: V2ApprovedCatalogEntry[] = [
  {
    "sourceProductId": "2e165069-1caf-49b2-aef2-a3bc2aa5d2e7",
    "slug": "urun-ithal-enginar",
    "sortOrder": 10,
    "physicalBoxBlocked": false,
    "tier": {
      "price3": 505,
      "price6": 495,
      "price12": 475,
      "targetNetAmount": 320
    },
    "previewRetailPrice": 605
  },
  {
    "sourceProductId": "d1870dec-23c6-49bf-bd12-d81e7f5aefcb",
    "slug": "urun-kucuk-enginar-ithal",
    "sortOrder": 20,
    "physicalBoxBlocked": false,
    "tier": {
      "price3": 415,
      "price6": 400,
      "price12": 380,
      "targetNetAmount": 250
    },
    "previewRetailPrice": 515
  },
  {
    "sourceProductId": "1701604c-5e02-4d30-86c3-a9a8f23f4cd1",
    "slug": "urun-besli-enginar",
    "sortOrder": 30,
    "physicalBoxBlocked": false,
    "tier": {
      "price3": 360,
      "price6": 350,
      "price12": 325,
      "targetNetAmount": 210
    },
    "previewRetailPrice": 455
  },
  {
    "sourceProductId": "f94a9b17-f6d7-4fcd-b20a-4ebb0a69317e",
    "slug": "urun-tek-enginar",
    "sortOrder": 40,
    "physicalBoxBlocked": false,
    "tier": {
      "price3": 305,
      "price6": 295,
      "price12": 275,
      "targetNetAmount": 170
    },
    "previewRetailPrice": 405
  },
  {
    "sourceProductId": "ea1a19ad-f1c6-48a1-9e87-997e6970eec3",
    "slug": "byk-sapsz-enginar-kalbi",
    "sortOrder": 50,
    "physicalBoxBlocked": false,
    "tier": {
      "price3": 545,
      "price6": 535,
      "price12": 515,
      "targetNetAmount": 350
    },
    "previewRetailPrice": 645
  },
  {
    "sourceProductId": "d81b60e4-770c-4db9-8904-859534233340",
    "slug": "urun-buyuk-sapli-kalp",
    "sortOrder": 60,
    "physicalBoxBlocked": false,
    "tier": {
      "price3": 545,
      "price6": 535,
      "price12": 515,
      "targetNetAmount": 350
    },
    "previewRetailPrice": 645
  },
  {
    "sourceProductId": "36dc64a4-581e-478a-8379-789921516515",
    "slug": "urun-sapsiz-kalp",
    "sortOrder": 70,
    "physicalBoxBlocked": false,
    "tier": {
      "price3": 440,
      "price6": 430,
      "price12": 405,
      "targetNetAmount": 270
    },
    "previewRetailPrice": 535
  },
  {
    "sourceProductId": "bcbef6a8-6bb8-46a3-8048-3b37f1ffffd3",
    "slug": "dogranmis_enginar",
    "sortOrder": 80,
    "physicalBoxBlocked": false,
    "tier": {
      "price3": 320,
      "price6": 310,
      "price12": 285,
      "targetNetAmount": 180
    },
    "previewRetailPrice": 415
  },
  {
    "sourceProductId": "106dcb15-bf8e-433f-8abc-356348580231",
    "slug": "urun-tekli-kucuk-baklali-enginar",
    "sortOrder": 90,
    "physicalBoxBlocked": false,
    "tier": {
      "price3": 440,
      "price6": 430,
      "price12": 405,
      "targetNetAmount": 270
    },
    "previewRetailPrice": 535
  },
  {
    "sourceProductId": "6bed357b-3db5-46d5-9b7c-d5c7aaf7944f",
    "slug": "urun-tekli-buyuk-baklali-enginar",
    "sortOrder": 100,
    "physicalBoxBlocked": false,
    "tier": {
      "price3": 440,
      "price6": 430,
      "price12": 405,
      "targetNetAmount": 270
    },
    "previewRetailPrice": 545
  },
  {
    "sourceProductId": "0b30e100-e487-4352-9aba-7b2d395e60b1",
    "slug": "tekli-enginar-salatasi",
    "sortOrder": 110,
    "physicalBoxBlocked": false,
    "tier": {
      "price3": 335,
      "price6": 320,
      "price12": 300,
      "targetNetAmount": 190
    },
    "previewRetailPrice": 435
  },
  {
    "sourceProductId": "75756e49-1644-4aa2-a9c7-cbbb9a5cc8c5",
    "slug": "urun-tekli-enginar-kalbi-salatasi",
    "sortOrder": 120,
    "physicalBoxBlocked": false,
    "tier": {
      "price3": 335,
      "price6": 320,
      "price12": 300,
      "targetNetAmount": 190
    },
    "previewRetailPrice": 435
  },
  {
    "sourceProductId": "6d0ae88b-7ad2-43db-b740-13d5ca22a00c",
    "slug": "urun-tekli-marine-enginar",
    "sortOrder": 130,
    "physicalBoxBlocked": false,
    "tier": {
      "price3": 335,
      "price6": 320,
      "price12": 300,
      "targetNetAmount": 190
    },
    "previewRetailPrice": 495
  },
  {
    "sourceProductId": "5c7dfe5c-957d-4503-a9fe-d5b2daa0a465",
    "slug": "urun-tekli-korili-marine-enginar",
    "sortOrder": 140,
    "physicalBoxBlocked": false,
    "tier": {
      "price3": 335,
      "price6": 320,
      "price12": 300,
      "targetNetAmount": 190
    },
    "previewRetailPrice": 495
  },
  {
    "sourceProductId": "3820f2a4-3877-4345-a29b-fc2c3a03831c",
    "slug": "urun-tekli-isli-enginar-kalbi",
    "sortOrder": 150,
    "physicalBoxBlocked": false,
    "tier": {
      "price3": 335,
      "price6": 320,
      "price12": 300,
      "targetNetAmount": 190
    },
    "previewRetailPrice": 495
  },
  {
    "sourceProductId": "f96e0573-3ebe-44fb-aebd-97647cd5ca3c",
    "slug": "urun-enginar-damitma-suyu-1lt",
    "sortOrder": 160,
    "physicalBoxBlocked": true,
    "tier": {
      "price3": 280,
      "price6": 270,
      "price12": 245,
      "targetNetAmount": 150
    },
    "previewRetailPrice": 375
  },
  {
    "sourceProductId": "cd122fbb-3f97-4406-889f-971267b4d5f0",
    "slug": "urun-tombul-bamya",
    "sortOrder": 170,
    "physicalBoxBlocked": false,
    "tier": {
      "price3": 280,
      "price6": 270,
      "price12": 245,
      "targetNetAmount": 150
    },
    "previewRetailPrice": 375
  },
  {
    "sourceProductId": "0c5f4580-0d36-4157-ba3e-36d8f4005058",
    "slug": "urun-kereviz",
    "sortOrder": 180,
    "physicalBoxBlocked": false,
    "tier": {
      "price3": 315,
      "price6": 300,
      "price12": 280,
      "targetNetAmount": 175
    },
    "previewRetailPrice": 495
  },
  {
    "sourceProductId": "aa1de384-fa8d-4ef7-a261-700efbf9e7b3",
    "slug": "urun-domates-sos",
    "sortOrder": 190,
    "physicalBoxBlocked": false,
    "tier": {
      "price3": 255,
      "price6": 240,
      "price12": 220,
      "targetNetAmount": 130
    },
    "previewRetailPrice": 355
  },
  {
    "sourceProductId": "f599705f-7b36-4c35-bd00-33ff520bb6a5",
    "slug": "urun-domates-biber-sos",
    "sortOrder": 200,
    "physicalBoxBlocked": false,
    "tier": {
      "price3": 280,
      "price6": 270,
      "price12": 245,
      "targetNetAmount": 150
    },
    "previewRetailPrice": 375
  },
  {
    "sourceProductId": "bdff42a1-6b57-400d-a94b-5c517fd53f30",
    "slug": "urun-kapya-biberli-domates-salcasi",
    "sortOrder": 210,
    "physicalBoxBlocked": false,
    "tier": {
      "price3": 225,
      "price6": 215,
      "price12": 195,
      "targetNetAmount": 110
    },
    "previewRetailPrice": 325
  },
  {
    "sourceProductId": "b0929606-f857-4342-83ed-a8510342bbe1",
    "slug": "urun-garnitur",
    "sortOrder": 220,
    "physicalBoxBlocked": false,
    "tier": {
      "price3": 225,
      "price6": 215,
      "price12": 195,
      "targetNetAmount": 110
    },
    "previewRetailPrice": 325
  },
  {
    "sourceProductId": "4c575803-b69a-47fd-8b39-cca66afc4469",
    "slug": "urun-bezelye",
    "sortOrder": 230,
    "physicalBoxBlocked": false,
    "tier": {
      "price3": 225,
      "price6": 215,
      "price12": 195,
      "targetNetAmount": 110
    },
    "previewRetailPrice": 325
  },
  {
    "sourceProductId": "80838c61-bf6c-4d4c-9152-c1cbd709e55c",
    "slug": "urun-tekli-misir",
    "sortOrder": 240,
    "physicalBoxBlocked": false,
    "tier": {
      "price3": 215,
      "price6": 200,
      "price12": 180,
      "targetNetAmount": 100
    },
    "previewRetailPrice": 315
  },
  {
    "sourceProductId": "83a162ef-608b-40e7-8e7c-bf1eef5c1d2d",
    "slug": "urun-teklibakla",
    "sortOrder": 250,
    "physicalBoxBlocked": false,
    "tier": {
      "price3": 280,
      "price6": 270,
      "price12": 245,
      "targetNetAmount": 150
    },
    "previewRetailPrice": 500
  },
  {
    "sourceProductId": "d150a574-db38-48f3-8328-6bdeff2f20a9",
    "slug": "urun-sarimsak",
    "sortOrder": 260,
    "physicalBoxBlocked": false,
    "tier": {
      "price3": 215,
      "price6": 200,
      "price12": 180,
      "targetNetAmount": 100
    },
    "previewRetailPrice": 315
  },
  {
    "sourceProductId": "03e6c652-be4f-4b1d-80a5-483dfba37910",
    "slug": "urun-borulce",
    "sortOrder": 270,
    "physicalBoxBlocked": false,
    "tier": {
      "price3": 320,
      "price6": 310,
      "price12": 285,
      "targetNetAmount": 180
    },
    "previewRetailPrice": 415
  },
  {
    "sourceProductId": "09cbeddc-86c5-4599-a255-19b2c253bd40",
    "slug": "urun-sevketibostan",
    "sortOrder": 280,
    "physicalBoxBlocked": false,
    "tier": {
      "price3": 255,
      "price6": 240,
      "price12": 220,
      "targetNetAmount": 130
    },
    "previewRetailPrice": 395
  },
  {
    "sourceProductId": "d362b3a4-a044-4a45-a408-e04d45ccbf1e",
    "slug": "urun-tekli-bamya-tursusu",
    "sortOrder": 290,
    "physicalBoxBlocked": false,
    "tier": {
      "price3": 280,
      "price6": 270,
      "price12": 245,
      "targetNetAmount": 150
    },
    "previewRetailPrice": 375
  },
  {
    "sourceProductId": "87dc7a4d-1e1e-4c4a-9c8b-f918eff31f6e",
    "slug": "urun-tekli-erik-tursusu",
    "sortOrder": 300,
    "physicalBoxBlocked": false,
    "tier": {
      "price3": 345,
      "price6": 335,
      "price12": 315,
      "targetNetAmount": 200
    },
    "previewRetailPrice": 445
  },
  {
    "sourceProductId": "b5e01373-9abb-49d7-8523-586c381849c9",
    "slug": "urun-tekli-pancar-tursusu",
    "sortOrder": 310,
    "physicalBoxBlocked": false,
    "tier": {
      "price3": 295,
      "price6": 280,
      "price12": 260,
      "targetNetAmount": 160
    },
    "previewRetailPrice": 395
  },
  {
    "sourceProductId": "b6069981-ae14-4315-8ce0-dd11a57fc3aa",
    "slug": "urun-tekli-karisik-tursu",
    "sortOrder": 320,
    "physicalBoxBlocked": false,
    "tier": {
      "price3": 295,
      "price6": 280,
      "price12": 260,
      "targetNetAmount": 160
    },
    "previewRetailPrice": 395
  },
  {
    "sourceProductId": "0cde0909-329f-4895-9bf3-ae9c52c612ab",
    "slug": "urun-tekli-ceyhan-aci-biber-tursusu",
    "sortOrder": 330,
    "physicalBoxBlocked": false,
    "tier": {
      "price3": 345,
      "price6": 335,
      "price12": 315,
      "targetNetAmount": 200
    },
    "previewRetailPrice": 445
  },
  {
    "sourceProductId": "65872265-e237-4c66-9da7-ff4c24a27894",
    "slug": "urun-tekli-jalapeno-tursusu",
    "sortOrder": 340,
    "physicalBoxBlocked": false,
    "tier": {
      "price3": 215,
      "price6": 200,
      "price12": 180,
      "targetNetAmount": 100
    },
    "previewRetailPrice": 315
  },
  {
    "sourceProductId": "121d4e3e-e5eb-49cc-a1bf-30d01928d3bd",
    "slug": "urun-tekli-kornison-tursusu",
    "sortOrder": 350,
    "physicalBoxBlocked": false,
    "tier": {
      "price3": 215,
      "price6": 200,
      "price12": 180,
      "targetNetAmount": 100
    },
    "previewRetailPrice": 315
  },
  {
    "sourceProductId": "b6417bbe-501b-4aca-abf3-f5a4cd517205",
    "slug": "urun-tekli-sarimsak-tursusu",
    "sortOrder": 360,
    "physicalBoxBlocked": false,
    "tier": {
      "price3": 215,
      "price6": 200,
      "price12": 180,
      "targetNetAmount": 100
    },
    "previewRetailPrice": 315
  }
];

export const V2_FRESH_ARTICHOKE_SLUGS = [
  'urun-20-taze-enginar',
  'urun-30-taze-enginar',
  'urun-50-taze-enginar',
  'urun-100-taze-enginar',
] as const;
