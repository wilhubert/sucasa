// Small shared visual pieces.

export function Stars({ value, max = 5 }: { value: number; max?: number }) {
  const full = Math.round(value);
  return (
    <span className="stars" aria-label={`${value.toFixed(1)} out of ${max} stars`}>
      {Array.from({ length: max }, (_, i) => (
        <span key={i} className={i < full ? 'star full' : 'star'}>
          {i < full ? '★' : '☆'}
        </span>
      ))}
    </span>
  );
}

export function Bar({ label, value, max, hint }: { label: string; value: number; max: number; hint?: string }) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  return (
    <div className="bar">
      <span className="bar-label">
        {label}
        {hint ? <span className="muted"> {hint}</span> : null}
      </span>
      <span className="bar-track">
        <span className="bar-fill" style={{ width: `${pct}%` }} />
      </span>
      <span className="bar-value">{value}</span>
    </div>
  );
}

export function formatCoins(n: number): string {
  return `${Math.round(n)}`;
}
