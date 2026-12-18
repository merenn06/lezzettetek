type JarMinimumProgressProps = {
  filled: number;
  label: string;
  compact?: boolean;
  waived?: boolean;
};

export default function JarMinimumProgress({
  filled,
  label,
  compact = false,
  waived = false,
}: JarMinimumProgressProps) {
  const complete = filled >= 3;
  const steps = [1, 2, 3];

  return (
    <div>
      <p
        className={`leading-snug ${
          waived || complete ? 'font-medium text-[#35452E]' : 'text-[#242424]'
        } ${compact ? 'text-xs' : 'text-sm'}`}
      >
        {label}
      </p>
      {waived ? null : (
      <div
        className={`flex gap-1.5 ${compact ? 'mt-1.5' : 'mt-2'}`}
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={3}
        aria-valuenow={Math.max(0, Math.min(3, filled))}
        aria-label={label}
      >
        {steps.map((step) => (
          <span
            key={step}
            className={`h-1.5 flex-1 rounded-full ${step <= filled ? 'bg-[#35452E]' : 'bg-[#E8E2D8]'}`}
          />
        ))}
      </div>
      )}
    </div>
  );
}
