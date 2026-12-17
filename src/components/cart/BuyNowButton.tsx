'use client';

type BuyNowButtonProps = {
  disabled?: boolean;
  pending?: boolean;
  onClick: () => void;
  className?: string;
  size?: 'card' | 'detail';
};

const SIZE_CLASS = {
  card: 'min-h-[44px] px-4 text-sm',
  detail: 'min-h-[48px] px-5 text-base',
} as const;

export default function BuyNowButton({
  disabled = false,
  pending = false,
  onClick,
  className = '',
  size = 'card',
}: BuyNowButtonProps) {
  return (
    <button
      type="button"
      disabled={disabled || pending}
      onClick={(event) => {
        event.preventDefault();
        event.stopPropagation();
        onClick();
      }}
      className={`btn-retail-buy flex w-full items-center justify-center rounded-lg transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C55A19] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 ${SIZE_CLASS[size]} ${className}`}
    >
      {pending ? 'Yönlendiriliyor...' : 'Hemen Al'}
    </button>
  );
}
