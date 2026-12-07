'use client';

import { useMemo } from 'react';
import { usePathname } from 'next/navigation';
import { MessageCircle } from 'lucide-react';
import { buildWhatsappProductInquiryMessage } from '@/lib/whatsapp/cart-message';
import WhatsAppSupportLink from '@/components/whatsapp/WhatsAppSupportLink';

type ProductWhatsappInquiryProps = {
  productName: string;
};

export default function ProductWhatsappInquiry({ productName }: ProductWhatsappInquiryProps) {
  const pathname = usePathname();
  const message = useMemo(() => {
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const pageUrl = `${origin}${pathname}`;
    return buildWhatsappProductInquiryMessage(productName, pageUrl);
  }, [productName, pathname]);

  return (
    <WhatsAppSupportLink
      message={message}
      source="product_detail"
      cartValue={0}
      itemCount={1}
      className="inline-flex items-center gap-1.5 text-sm font-medium text-[#35452E] underline decoration-[#35452E]/30 underline-offset-[3px] transition-colors hover:text-[#2a3724] hover:decoration-[#35452E]/55"
    >
      <MessageCircle className="h-4 w-4 shrink-0 text-[#25D366]" strokeWidth={2} aria-hidden />
      Ürün hakkında bilgi alın
    </WhatsAppSupportLink>
  );
}