'use client';

import WhatsAppSupportLink from '@/components/whatsapp/WhatsAppSupportLink';

type ProductsWhatsAppBandClientProps = {
  message: string;
};

export default function ProductsWhatsAppBandClient({ message }: ProductsWhatsAppBandClientProps) {
  return (
    <section className="my-4 md:my-5">
      <div className="mx-auto max-w-3xl bg-[#F7F3E8]/60 px-4 py-6 text-center md:px-10 md:py-8">
        <h2 className="font-playfair text-lg font-semibold text-[#242424] md:text-xl">
          Alışverişinizde size yardımcı olalım
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-[#242424]/80">
          Ürünlerimiz hakkında bilgi almak veya sipariş oluşturmak için bize ulaşabilirsiniz.
        </p>
        <WhatsAppSupportLink
          message={message}
          source="product_list"
          cartValue={0}
          itemCount={0}
          className="mt-4 inline-flex items-center justify-center rounded-full border border-[#35452E] bg-transparent px-6 py-2.5 text-sm font-semibold text-[#35452E] transition-colors hover:bg-[#35452E] hover:text-white"
        >
          WhatsApp Destek Hattı
        </WhatsAppSupportLink>
      </div>
    </section>
  );
}