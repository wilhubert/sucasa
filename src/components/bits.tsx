// Small shared visual pieces, built on the wireframe stylesheet vocabulary
// (.ph placeholders, .bar progress, .stars ratings).

export function Stars({ value, max = 5 }: { value: number; max?: number }) {
  const full = Math.round(value);
  return (
    <span className="stars" aria-label={`${value.toFixed(1)} out of ${max} stars`}>
      {Array.from({ length: max }, (_, i) => (
        <span key={i} className={i < full ? 'full' : ''}>
          {i < full ? '★' : '☆'}
        </span>
      ))}
    </span>
  );
}

export function Bar({ label, value, max, hint }: { label: string; value: number; max: number; hint?: string }) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  return (
    <div className="barrow">
      <span className="m">
        {label}
        {hint ? ` ${hint}` : ''}
      </span>
      <span className="bar">
        <i style={{ width: `${pct}%` }} />
      </span>
      <span className="m bar-value">{value}</span>
    </div>
  );
}

/** Picture placeholder: swap for real illustration later (stylesheet section 8). */
export function Ph({ label, height }: { label: string; height?: number }) {
  return (
    <div className="ph" style={height ? { height } : undefined}>
      {label}
    </div>
  );
}
