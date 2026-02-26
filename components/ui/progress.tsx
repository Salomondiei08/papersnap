type ProgressProps = {
  value: number;
};

export function Progress({ value }: ProgressProps) {
  const clamped = Math.max(0, Math.min(100, value));

  return (
    <div
      aria-label="Progress"
      aria-valuemax={100}
      aria-valuemin={0}
      aria-valuenow={clamped}
      role="progressbar"
      className="h-2 w-full overflow-hidden rounded-full bg-[var(--surface-muted)]"
    >
      <div
        className="h-full rounded-full bg-[var(--accent)] transition-all duration-300"
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}
