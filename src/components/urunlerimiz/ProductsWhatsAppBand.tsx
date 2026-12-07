import { WHATSAPP_PRODUCT_LIST_MESSAGE } from '@/lib/whatsapp/constants';
import ProductsWhatsAppBandClient from './ProductsWhatsAppBandClient';

export default function ProductsWhatsAppBand() {
  return <ProductsWhatsAppBandClient message={WHATSAPP_PRODUCT_LIST_MESSAGE} />;
}