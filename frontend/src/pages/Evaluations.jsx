import { useState } from "react";

const MOCK_EVALS = [
  { id: 1, date: "2026-03-08", total: 50, accuracy: "94%", grounded: "30/30", ungrounded: "2/5", sourceHit: "100%" },
  { id: 2, date: "2026-03-07", total: 50, accuracy: "90%", grounded: "28/30", ungrounded: "2/5", sourceHit: "93%" },
];

export default function Evaluations() {
  const [evals] = useState(MOCK_EVALS);

  return (
    <div>
      <div className="page-header">
        <h2>Evaluations</h2>
        <p className="page-subtitle">RAG pipeline evaluation results against the golden set</p>
      </div>

      <div className="eval-grid">
        <div className="stat-card">
          <div className="stat-value">94%</div>
          <div className="stat-label">Latest Accuracy</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">50</div>
          <div className="stat-label">Test Questions</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">100%</div>
          <div className="stat-label">Source Hit Rate</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">13</div>
          <div className="stat-label">Categories</div>
        </div>
      </div>

      <div className="table-container">
        <table className="data-table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Questions</th>
              <th>Accuracy</th>
              <th>Grounded</th>
              <th>Ungrounded</th>
              <th>Source Hit</th>
            </tr>
          </thead>
          <tbody>
            {evals.map((ev) => (
              <tr key={ev.id}>
                <td>{ev.date}</td>
                <td>{ev.total}</td>
                <td><span className="badge-green">{ev.accuracy}</span></td>
                <td>{ev.grounded}</td>
                <td>{ev.ungrounded}</td>
                <td>{ev.sourceHit}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
