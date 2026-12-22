'use client';

import { useEffect } from 'react';
import { useSearchParams } from 'next/navigation';

export type StoreSearchParams = {
  kategori: string | null;
  q: string;
  liste: string | null;
  search: string;
};

type SearchParamsSyncProps = {
  onChange: (params: StoreSearchParams) => void;
};

export default function SearchParamsSync({ onChange }: SearchParamsSyncProps) {
  const searchParams = useSearchParams();
  const kategori = searchParams.get('kategori');
  const q = searchParams.get('q') ?? '';
  const liste = searchParams.get('liste');
  const search = searchParams.toString();

  useEffect(() => {
    onChange({ kategori, q, liste, search });
  }, [kategori, q, liste, search, onChange]);

  return null;
}
