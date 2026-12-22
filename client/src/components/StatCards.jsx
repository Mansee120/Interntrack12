const CARDS = [
  { key: 'total', label: 'Total applications', tone: 'total' },
  { key: 'Applied', label: 'Applied', tone: 'applied' },
  { key: 'Interview', label: 'Interviewing', tone: 'interview' },
  { key: 'Offer', label: 'Offers', tone: 'offer' },
  { key: 'Rejected', label: 'Rejected', tone: 'rejected' },
];

export default function StatCards({ stats }) {
  return (
    <section className="stats-grid" aria-label="Application summary">
      {CARDS.map((card) => (
        <article key={card.key} className={`stat-card stat-${card.tone}`}>
          <span className="stat-value">{stats?.[card.key] ?? 0}</span>
          <span className="stat-label">{card.label}</span>
        </article>
      ))}
    </section>
  );
}
