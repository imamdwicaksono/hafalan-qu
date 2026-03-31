export function StatCard({
  label,
  value,
  tone
}: {
  label: string;
  value: number;
  tone: "sand" | "forest" | "sun" | "ink";
}) {
  return (
    <article className={`stat-card tone-${tone}`}>
      <p className="stat-label">{label}</p>
      <p className="stat-value">{value}</p>
    </article>
  );
}
