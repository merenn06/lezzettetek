import { Suspense } from 'react';

export default function CheckoutLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-white px-4 py-16 text-center text-[#242424]">
          <p className="text-sm">Ödeme ekranı hazırlanıyor...</p>
        </main>
      }
    >
      {children}
    </Suspense>
  );
}
