type JarSilhouetteIconProps = {
  filled?: boolean;
  className?: string;
  size?: 'sm' | 'md';
};

export default function JarSilhouetteIcon({
  filled = false,
  className = '',
  size = 'md',
}: JarSilhouetteIconProps) {
  const w = size === 'sm' ? 22 : 28;
  const h = size === 'sm' ? 30 : 38;

  return (
    <svg
      width={w}
      height={h}
      viewBox="0 0 28 38"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden
    >
      <path
        d="M8 4h12v3H8V4z"
        fill={filled ? '#35452E' : '#E8E2D8'}
      />
      <rect x="6" y="7" width="16" height="4" rx="1" fill={filled ? '#2a3724' : '#D9D2C6'} />
      <path
        d="M7 11h14c1.1 0 2 .9 2 2v20c0 2.2-1.8 4-4 4H9c-2.2 0-4-1.8-4-4V13c0-1.1.9-2 2-2z"
        fill={filled ? '#E8F0E4' : '#FAF8F3'}
        stroke={filled ? '#35452E' : '#C9C0B4'}
        strokeWidth="1.25"
      />
      {filled && (
        <ellipse cx="14" cy="24" rx="5" ry="6" fill="#35452E" fillOpacity="0.12" />
      )}
    </svg>
  );
}