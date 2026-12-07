import Link from 'next/link';

type Step = 'cart' | 'checkout' | 'confirmation';

export default function CheckoutProgressSteps({ current }: { current: Step }) {
  const steps = [
    { id: 'cart' as const, label: 'Sepet', href: '/cart' },
    { id: 'checkout' as const, label: 'Teslimat ve Ödeme', href: null },
    { id: 'confirmation' as const, label: 'Sipariş Onayı', href: null },
  ];

  const currentIndex = steps.findIndex((s) => s.id === current);

  return (
    <nav aria-label="Alışveriş adımları" className="mb-8 md:mb-10">
      <ol className="flex flex-wrap items-center gap-y-2 text-sm md:text-[15px]">
        {steps.map((step, index) => {
          const isComplete = index < currentIndex;
          const isCurrent = step.id === current;
          const isUpcoming = index > currentIndex;

          let labelClass = 'text-[#242424]/45';
          if (isCurrent) labelClass = 'font-semibold text-[#35452E]';
          else if (isComplete) labelClass = 'font-medium text-[#242424]';

          const dot = (
            <span
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold tabular-nums ${
                isCurrent
                  ? 'bg-[#35452E] text-white'
                  : isComplete
                    ? 'bg-[#F7F3E8] text-[#35452E] ring-1 ring-[#35452E]/25'
                    : 'bg-[#F7F3E8] text-[#242424]/40'
              }`}
              aria-hidden
            >
              {index + 1}
            </span>
          );

          return (
            <li key={step.id} className="flex min-w-0 items-center">
              {index > 0 && (
                <span
                  className={`mx-2 hidden h-px w-6 sm:mx-3 sm:inline-block md:w-10 ${
                    index <= currentIndex ? 'bg-[#35452E]/35' : 'bg-[#E8E2D8]'
                  }`}
                  aria-hidden
                />
              )}
              <div className="flex min-w-0 items-center gap-2">
                {step.href && !isCurrent ? (
                  <Link
                    href={step.href}
                    className="flex min-w-0 items-center gap-2 transition-colors hover:text-[#35452E]"
                  >
                    {dot}
                    <span className={`truncate underline-offset-2 hover:underline ${labelClass}`}>
                      {step.label}
                    </span>
                  </Link>
                ) : (
                  <>
                    {dot}
                    <span className={`truncate ${labelClass}`} aria-current={isCurrent ? 'step' : undefined}>
                      {step.label}
                    </span>
                  </>
                )}
              </div>
              {isUpcoming && index < steps.length - 1 && (
                <span className="mx-2 inline-block h-px w-4 bg-[#E8E2D8] sm:hidden" aria-hidden />
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}