/**
 * Tek Lezzet V2 maliyet doğrulaması (canlı DB yazmaz).
 * node scripts/tek-lezzet-v2-cost-validation.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const SETTINGS = {
  generalExpensePct: 25,
  onlineDiscountPercent: 3,
  onlineDiscountCap: 100,
  packaging: { 1: 25, 3: 40, 6: 60, 12: 100 },
  shippingPrepaid: { 1: 135, 3: 140, 6: 170, 12: 220 },
  shippingCod: { 1: 180, 3: 210, 6: 240, 12: 300 },
  customerShippingFee: 100,
  freeShippingThreshold: 1990,
};

const PAYMENTS = [
  { id: 'online', label: 'tahsilatsiz', field: 'shippingPrepaid' },
  { id: 'cod', label: 'kapida', field: 'shippingCod' },
];

const PRODUCTS = [
  { label: 'Büyük enginar', r: 605, t: 320, p: { 3: 505, 6: 495, 12: 475 } },
  { label: 'Küçük enginar', r: 515, t: 250, p: { 3: 415, 6: 400, 12: 380 } },
  { label: "5'li enginar", r: 455, t: 210, p: { 3: 360, 6: 350, 12: 325 } },
  { label: "4'lü sofralık enginar", r: 405, t: 170, p: { 3: 305, 6: 295, 12: 275 } },
  { label: 'Büyük sapsız enginar kalbi', r: 645, t: 350, p: { 3: 545, 6: 535, 12: 515 } },
  { label: 'Büyük saplı enginar kalbi', r: 645, t: 350, p: { 3: 545, 6: 535, 12: 515 } },
  { label: 'Sapsız enginar kalbi', r: 535, t: 270, p: { 3: 440, 6: 430, 12: 405 } },
  { label: 'Doğranmış enginar', r: 415, t: 180, p: { 3: 320, 6: 310, 12: 285 } },
  { label: 'Küçük baklalı enginar', r: 535, t: 270, p: { 3: 440, 6: 430, 12: 405 } },
  { label: 'Büyük baklalı enginar', r: 545, t: 270, p: { 3: 440, 6: 430, 12: 405 } },
  { label: 'Enginar salatası', r: 435, t: 190, p: { 3: 335, 6: 320, 12: 300 } },
  { label: 'Enginar kalbi salatası', r: 435, t: 190, p: { 3: 335, 6: 320, 12: 300 } },
  { label: 'Kapyalı marine enginar', r: 495, t: 190, p: { 3: 335, 6: 320, 12: 300 } },
  { label: 'Körili marine enginar', r: 495, t: 190, p: { 3: 335, 6: 320, 12: 300 } },
  { label: 'İsli enginar kalbi', r: 495, t: 190, p: { 3: 335, 6: 320, 12: 300 } },
  { label: 'Damıtılmış enginar suyu 1 L', r: 375, t: 150, p: { 3: 280, 6: 270, 12: 245 } },
  { label: 'Sultani bamya', r: 375, t: 150, p: { 3: 280, 6: 270, 12: 245 } },
  { label: 'Kereviz', r: 495, t: 175, p: { 3: 315, 6: 300, 12: 280 } },
  { label: 'Domates sosu', r: 355, t: 130, p: { 3: 255, 6: 240, 12: 220 } },
  { label: 'Domates ve biber sosu', r: 375, t: 150, p: { 3: 280, 6: 270, 12: 245 } },
  { label: 'Domates salçası', r: 325, t: 110, p: { 3: 225, 6: 215, 12: 195 } },
  { label: 'Garnitür', r: 325, t: 110, p: { 3: 225, 6: 215, 12: 195 } },
  { label: 'Bezelye', r: 325, t: 110, p: { 3: 225, 6: 215, 12: 195 } },
  { label: 'Mısır', r: 315, t: 100, p: { 3: 215, 6: 200, 12: 180 } },
  { label: 'İç bakla', r: 500, t: 150, p: { 3: 280, 6: 270, 12: 245 } },
  { label: 'Marine sarımsak', r: 315, t: 100, p: { 3: 215, 6: 200, 12: 180 } },
  { label: 'Börülce', r: 415, t: 180, p: { 3: 320, 6: 310, 12: 285 } },
  { label: 'Şevketibostan', r: 395, t: 130, p: { 3: 255, 6: 240, 12: 220 } },
  { label: 'Bamya turşusu', r: 375, t: 150, p: { 3: 280, 6: 270, 12: 245 } },
  { label: 'Erik turşusu', r: 445, t: 200, p: { 3: 345, 6: 335, 12: 315 } },
  { label: 'Pancar turşusu', r: 395, t: 160, p: { 3: 295, 6: 280, 12: 260 } },
  { label: 'Karışık turşu', r: 395, t: 160, p: { 3: 295, 6: 280, 12: 260 } },
  { label: 'Ceyhan acı biber turşusu', r: 445, t: 200, p: { 3: 345, 6: 335, 12: 315 } },
  { label: 'Jalapeno turşusu', r: 315, t: 100, p: { 3: 215, 6: 200, 12: 180 } },
  { label: 'Kornişon turşusu', r: 315, t: 100, p: { 3: 215, 6: 200, 12: 180 } },
  { label: 'Sarımsak turşusu', r: 315, t: 100, p: { 3: 215, 6: 200, 12: 180 } },
];

const round = (n) => Math.round(n * 100) / 100;
const netMult = 1 - SETTINGS.generalExpensePct / 100;

function customerShipping(productTotal) {
  return productTotal >= SETTINGS.freeShippingThreshold ? 0 : SETTINGS.customerShippingFee;
}

function onlineDiscountAmount(productTotal) {
  if (productTotal <= 0) return 0;
  const raw = round((productTotal * SETTINGS.onlineDiscountPercent) / 100);
  return round(Math.min(raw, SETTINGS.onlineDiscountCap));
}

/**
 * Kalan = (ürün toplamı - online indirim + müşteri kargo) × 0,75 - gerçek kargo - paketleme
 * Kapıda/havale senaryolarında online indirim 0.
 */
function remainingAmount(productTotal, capacity, paymentField, paymentId) {
  const custShip = customerShipping(productTotal);
  const onlineDisc = paymentId === 'online' ? onlineDiscountAmount(productTotal) : 0;
  const packaging = SETTINGS.packaging[capacity];
  const ship = SETTINGS[paymentField][capacity];
  const netRevenue = round(productTotal - onlineDisc + custShip);
  const generalExpense = round(netRevenue * (SETTINGS.generalExpensePct / 100));
  const actualRemaining = round(netRevenue * netMult - ship - packaging);
  return {
    customerShipping: custShip,
    onlineDiscount: onlineDisc,
    packagingCost: packaging,
    shippingCost: ship,
    generalExpense,
    actualRemaining,
  };
}

function homogeneousScenarios() {
  const out = [];
  for (const product of PRODUCTS) {
    for (const capacity of [3, 6, 12]) {
      for (const pay of PAYMENTS) {
        const unit = product.p[capacity];
        const productTotal = unit * capacity;
        const costs = remainingAmount(productTotal, capacity, pay.field, pay.id);
        const targetNet = product.t * capacity;
        const retailTotal = product.r * capacity;
        const discountPct =
          retailTotal > 0 ? round(((retailTotal - productTotal) / retailTotal) * 1000) / 10 : 0;
        out.push({
          kind: 'homogeneous',
          payment: pay.id,
          label: product.label,
          capacity,
          productTotal,
          ...costs,
          targetNet,
          targetGap: round(costs.actualRemaining - targetNet),
          belowTarget: costs.actualRemaining < targetNet - 0.009,
          discountPct,
          unit,
        });
      }
    }
  }
  return out;
}

function minUnitPriceForTarget(product, capacity, paymentField) {
  const packaging = SETTINGS.packaging[capacity];
  const ship = SETTINGS[paymentField][capacity];
  const target = product.t * capacity;
  const needRevenue = (target + ship + packaging) / netMult;
  const solve = (custShip) => (needRevenue - custShip) / capacity;
  const pNoShip = solve(0);
  if (pNoShip * capacity >= SETTINGS.freeShippingThreshold) {
    return round(Math.ceil(pNoShip * 100) / 100);
  }
  return round(Math.ceil(solve(SETTINGS.customerShippingFee) * 100) / 100);
}

/**
 * Tam kapasite karışık kutular için DP:
 * dp[j][total] = { minTarget, maxTarget }
 */
function dpMixedBounds(capacity, paymentField, paymentId) {
  const maxUnit = Math.max(...PRODUCTS.map((pr) => pr.p[capacity]));
  const maxTotal = capacity * maxUnit + 1;
  const dp = Array.from({ length: capacity + 1 }, () =>
    Array.from({ length: maxTotal }, () => null)
  );
  dp[0][0] = { minTarget: 0, maxTarget: 0 };

  for (const product of PRODUCTS) {
    const unit = product.p[capacity];
    const perTarget = product.t;
    const next = Array.from({ length: capacity + 1 }, () =>
      Array.from({ length: maxTotal }, () => null)
    );
    for (let j = 0; j <= capacity; j++) {
      for (let total = 0; total < maxTotal; total++) {
        const cur = dp[j][total];
        if (!cur) continue;
        const keep = next[j][total];
        if (!keep || cur.maxTarget > keep.maxTarget) {
          next[j][total] = {
            minTarget: keep ? Math.min(keep.minTarget, cur.minTarget) : cur.minTarget,
            maxTarget: keep ? Math.max(keep.maxTarget, cur.maxTarget) : cur.maxTarget,
          };
        }
        for (let k = 1; k <= capacity - j; k++) {
          const nj = j + k;
          const nt = total + k * unit;
          if (nt >= maxTotal) break;
          const addMin = cur.minTarget + k * perTarget;
          const addMax = cur.maxTarget + k * perTarget;
          const slot = next[nj][nt];
          if (!slot) {
            next[nj][nt] = { minTarget: addMin, maxTarget: addMax };
          } else {
            slot.minTarget = Math.min(slot.minTarget, addMin);
            slot.maxTarget = Math.max(slot.maxTarget, addMax);
          }
        }
      }
    }
    for (let j = 0; j <= capacity; j++) {
      for (let total = 0; total < maxTotal; total++) {
        dp[j][total] = next[j][total];
      }
    }
  }

  let globalMinGap = Infinity;
  let globalWorst = null;
  const boundary = [];
  const belowList = [];

  for (let total = 0; total < maxTotal; total++) {
    const cell = dp[capacity][total];
    if (!cell) continue;
    const costs = remainingAmount(total, capacity, paymentField, paymentId);
    const gapAtMaxTarget = round(costs.actualRemaining - cell.maxTarget);
    const gapAtMinTarget = round(costs.actualRemaining - cell.minTarget);
    if (gapAtMaxTarget < globalMinGap) {
      globalMinGap = gapAtMaxTarget;
      globalWorst = {
        capacity,
        paymentField,
        productTotal: total,
        minTargetNet: cell.minTarget,
        maxTargetNet: cell.maxTarget,
        targetGapWorst: gapAtMaxTarget,
        targetGapBest: gapAtMinTarget,
        ...costs,
      };
    }
    if (gapAtMaxTarget < -0.009) {
      belowList.push({
        capacity,
        productTotal: total,
        maxTargetNet: cell.maxTarget,
        actualRemaining: costs.actualRemaining,
        targetGap: gapAtMaxTarget,
      });
    }
    if (total >= 1880 && total <= 2100) {
      boundary.push({
        capacity,
        productTotal: total,
        customerShipping: costs.customerShipping,
        minTargetNet: cell.minTarget,
        maxTargetNet: cell.maxTarget,
        targetGapWorst: gapAtMaxTarget,
        actualRemaining: costs.actualRemaining,
      });
    }
  }

  return { globalMinGap, globalWorst, belowList, boundary, combinationsAtCapacity: dp[capacity].filter(Boolean).length };
}

const homogeneous = homogeneousScenarios();
const homogeneousBelow = homogeneous.filter((r) => r.belowTarget);

const mixedDp = [];
for (const pay of PAYMENTS) {
  for (const capacity of [3, 6, 12]) {
    const res = dpMixedBounds(capacity, pay.field, pay.id);
    mixedDp.push({
      payment: pay.id,
      capacity,
      ...res,
    });
  }
}

const mixedBelow = mixedDp.flatMap((r) =>
  r.belowList.map((b) => ({ payment: r.payment, ...b }))
);

function campaign995OnlineImpact(quantity) {
  const productTotal = 995 * quantity;
  const prepaidNoOnline = remainingAmount(productTotal, 3, 'shippingPrepaid', 'cod');
  const prepaidOnline = remainingAmount(productTotal, 3, 'shippingPrepaid', 'online');
  return {
    quantity,
    productTotal,
    customerShipping: prepaidOnline.customerShipping,
    onlineDiscount: prepaidOnline.onlineDiscount,
    remainingWithOnline: prepaidOnline.actualRemaining,
    remainingWithoutOnlineDiscount: prepaidNoOnline.actualRemaining,
    onlineOnlyImpactOnRemaining: round(
      prepaidNoOnline.actualRemaining - prepaidOnline.actualRemaining
    ),
  };
}

const campaign995Scenarios = [1, 2].map((q) => campaign995OnlineImpact(q));

const mixedCartScenarios = [
  { label: '2×995 kampanya (ücretsiz kargo eşiği)', productTotal: 1990 },
  { label: '1990 + 500 perakende', productTotal: 2490 },
  { label: '1500 kutu + 600 ürün', productTotal: 2100 },
].map((s) => {
  const online = remainingAmount(s.productTotal, 6, 'shippingPrepaid', 'online');
  const noDisc = remainingAmount(s.productTotal, 6, 'shippingPrepaid', 'cod');
  return {
    ...s,
    onlineDiscount: online.onlineDiscount,
    customerShipping: online.customerShipping,
    remainingOnline: online.actualRemaining,
    onlineImpact: round(noDisc.actualRemaining - online.actualRemaining),
  };
});

const suggestions = homogeneousBelow.map((r) => {
  const product = PRODUCTS.find((p) => p.label === r.label);
  const payField = PAYMENTS.find((p) => p.id === r.payment).field;
  const minUnit = minUnitPriceForTarget(product, r.capacity, payField);
  return {
    ...r,
    suggestMinUnitPrice: minUnit,
    suggestDeltaPerJar: round(minUnit - r.unit),
  };
});

const outDir = path.join(__dirname, '../supabase/sql/reports');
fs.mkdirSync(outDir, { recursive: true });
const reportPath = path.join(outDir, 'tek_lezzet_v2_cost_validation.json');

const report = {
  generatedAt: new Date().toISOString(),
  settings: SETTINGS,
  homogeneousCount: homogeneous.length,
  homogeneousBelowCount: homogeneousBelow.length,
  mixedDpSummary: mixedDp.map(({ payment, capacity, globalMinGap, globalWorst, combinationsAtCapacity, belowList }) => ({
    payment,
    capacity,
    globalMinGap,
    combinationsAtCapacity,
    belowCount: belowList.length,
    globalWorst,
  })),
  homogeneousBelow,
  mixedBelow,
  homogeneous,
  boundaryNear1990: mixedDp.flatMap((r) =>
    r.boundary.map((b) => ({ payment: r.payment, ...b }))
  ),
  belowTargetSuggestions: suggestions,
  campaign995OnlineImpact: campaign995Scenarios,
  mixedCartOnlineShipping: mixedCartScenarios,
};

fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));

console.log('homogeneous scenarios:', homogeneous.length);
console.log('homogeneous below target:', homogeneousBelow.length);
console.log('mixed DP below target rows:', mixedBelow.length);
for (const m of mixedDp) {
  console.log(
    `  ${m.payment} ${m.capacity}lu: min gap ${m.globalMinGap} TL (${m.combinationsAtCapacity} toplam fiyat noktası)`
  );
}
console.log('report:', reportPath);