export function MetricPill({ label, value, accent = "warm" }) {
  return (
    <div className={`metric-pill metric-pill--${accent}`}>
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

