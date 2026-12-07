'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { FormEvent, useEffect, useState } from 'react';

type HeaderSearchProps = {
  id?: string;
  className?: string;
  inputClassName?: string;
};

export default function HeaderSearch({
  id = 'header-urun-ara',
  className = '',
  inputClassName = '',
}: HeaderSearchProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [value, setValue] = useState('');

  const onProductsPage = pathname.startsWith('/urunlerimiz');

  useEffect(() => {
    if (onProductsPage) {
      setValue(searchParams.get('q') ?? '');
    }
  }, [onProductsPage, searchParams]);

  const submit = (q: string) => {
    const trimmed = q.trim();
    if (onProductsPage) {
      const params = new URLSearchParams(searchParams.toString());
      if (trimmed) params.set('q', trimmed);
      else params.delete('q');
      const query = params.toString();
      router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
    } else {
      router.push(trimmed ? `/urunlerimiz?q=${encodeURIComponent(trimmed)}` : '/urunlerimiz');
    }
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    submit(value);
  };

  return (
    <form onSubmit={onSubmit} className={`relative w-full ${className}`} role="search">
      <label htmlFor={id} className="sr-only">
        Ürün ara
      </label>
      <input
        id={id}
        type="search"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="Ürün veya lezzet ara…"
        autoComplete="off"
        className={`w-full rounded-full border border-[#E8E2D8] bg-[#FAFAFA] py-2.5 pl-11 pr-4 text-base text-[#242424] placeholder:text-[#242424]/45 focus:border-[#35452E]/35 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#35452E]/15 md:py-3 ${inputClassName}`}
      />
      <svg
        className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#242424]/45"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        strokeWidth={2}
        aria-hidden
      >
        <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35M10 18a8 8 0 100-16 8 8 0 000 16z" />
      </svg>
    </form>
  );
}