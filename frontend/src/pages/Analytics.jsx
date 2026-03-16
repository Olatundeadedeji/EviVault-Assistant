export default function Analytics() {
  const stats = [
    { label: "Total Queries", value: "1,247", change: "+12%" },
    { label: "Documents Indexed", value: "5", change: "+0" },
    { label: "Avg Confidence", value: "High", change: "" },
    { label: "Grounded Rate", value: "87%", change: "+3%" },
  ];

  const topCategories = [
    { name: "Compute Policy", queries: 312, pct: 25 },
    { name: "Safety Guidelines", queries: 245, pct: 20 },
    { name: "Cluster Operations", queries: 198, pct: 16 },
    { name: "Model Release", queries: 156, pct: 12 },
    { name: "Data Governance", queries: 124, pct: 10 },
  ];

  return (
    <div>
      <div className="page-header">
        <h2>Analytics</h2>
        <p className="page-subtitle">Usage insights and query performance metrics</p>
      </div>

      <div className="eval-grid">
        {stats.map((s) => (
          <div className="stat-card" key={s.label}>
            <div className="stat-value">{s.value}</div>
            <div className="stat-label">{s.label}</div>
            {s.change && <div className="stat-change">{s.change}</div>}
          </div>
        ))}
      </div>

      <div className="analytics-section">
        <h3>Top Query Categories</h3>
        <div className="bar-chart">
          {topCategories.map((cat) => (
            <div className="bar-row" key={cat.name}>
              <span className="bar-label">{cat.name}</span>
              <div className="bar-track">
                <div className="bar-fill" style={{ width: `${cat.pct * 4}%` }} />
              </div>
              <span className="bar-value">{cat.queries}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
