export function Mark({ className }: { className?: string }) {
  return (
    <svg viewBox="3 3 26 26" aria-hidden="true" className={className}>
      <path className="fill-yours" d="M3 3h18v18H3z" />
      <path className="fill-theirs" d="M11 11h18v18H11z" />
      <path className="fill-text" d="M11 11h10v10H11z" />
    </svg>
  );
}
