import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

export const metadata: Metadata = {
  title: '995 TL Kampanyası | Tek Lezzet',
  robots: { index: false, follow: false },
};

export const dynamic = 'force-dynamic';

export default function Campaign995Page() {
  notFound();
}
