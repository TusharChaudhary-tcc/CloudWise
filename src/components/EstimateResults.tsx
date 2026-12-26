"use client";

import { forwardRef } from "react";
import Link from "next/link";
import ElasticityChart from "@/components/ElasticityChart";
import { EstimateResult } from "@/lib/types";

const modelDescriptions: Record<string, string> = {
  IaaS: "Rent servers and manage their operating systems.",
  PaaS: "Deploy your app without managing its servers.",
  SaaS: "Use a ready-to-run application managed for you.",
  "Public Cloud": "Provider infrastructure available over the internet.",
  "Private Cloud": "Infrastructure reserved for one organization.",
  "Hybrid Cloud": "A combination of private and public infrastructure.",
};

interface EstimateResultsProps {
  result: EstimateResult;
  isDemo: boolean;
  onClose: () => void;
  closeLabel?: string;
}

const EstimateResults = forwardRef<HTMLElement, EstimateResultsProps>(function EstimateResults(
  { result, isDemo, onClose, closeLabel = "Close estimate results" },
  ref
) {
  const lowestCost = result.costs.reduce(
    (lowest, item) => item.total < lowest.total ? item : lowest,
    result.costs[0]
  );

  return (
    <section ref={ref} className="estimate-results" aria-labelledby="estimate-results-title" aria-live="polite">
      <header className="results-header">
        <div>
          <p className="eyebrow">{isDemo ? "Sample estimate" : "Estimate complete"}</p>
          <h2 id="estimate-results-title">Your cloud workload results</h2>
        </div>
        <button type="button" className="result-close" aria-label={closeLabel} title={closeLabel} onClick={onClose}>×</button>
      </header>

      <div id="advisor" className="results-recommendations">
        {[result.recommendation.serviceModel, result.recommendation.deploymentModel].map((model, index) => (
          <article className="result-model" key={model}>
            <span>{index === 0 ? "SERVICE MODEL" : "DEPLOYMENT MODEL"}</span>
            <strong>{model}</strong>
            <p>{modelDescriptions[model]}</p>
            <div className="result-reason"><b>Why recommended</b><p>{result.recommendation.reasons[index]}</p></div>
          </article>
        ))}
      </div>
      <Link href="/how-we-decide" className="inline-link">How the recommendations work →</Link>

      <section id="cost" className="result-section">
        <div className="result-section-title"><div><span className="eyebrow">MONTHLY COST · 30 DAYS</span><h3>Five infrastructure options</h3></div><span className="rate-card-pill">Fictional ABES rates</span></div>
        <div className="result-cost-grid">
          {result.costs.map((cost) => (
            <article className={`result-cost-card${cost.option === lowestCost.option ? " is-lowest" : ""}`} key={cost.option}>
              <div className="result-cost-name"><strong>{cost.option}</strong>{cost.option === lowestCost.option && <span>Lowest</span>}</div>
              <p className="result-cost-total">₹{cost.total.toLocaleString("en-IN")}<small>/month</small></p>
              <dl>
                <div><dt>Compute</dt><dd>₹{cost.compute.toLocaleString("en-IN")}</dd></div>
                <div><dt>Storage</dt><dd>₹{cost.storage.toLocaleString("en-IN")}</dd></div>
                <div><dt>Transfer</dt><dd>₹{cost.transfer.toLocaleString("en-IN")}</dd></div>
              </dl>
              <details><summary>Formula &amp; assumption</summary><p>{cost.formula}</p><small>{cost.assumption}</small></details>
            </article>
          ))}
        </div>
        <p className="result-caveat">Lowest cost is one factor; consider workload requirements and the recommended architecture too.</p>
      </section>

      <section id="elasticity" className="result-section">
        <div className="result-section-title"><div><span className="eyebrow">ELASTICITY · 24 HOURS</span><h3>Capacity and traffic simulation</h3></div></div>
        <p className="result-copy">Autoscaling adjusts instances as demand changes. New instances serve traffic from the following hour.</p>
        <div className="result-elasticity-grid">
          <div className="result-chart"><ElasticityChart data={result.elasticity.hourly} fixedInstances={result.elasticity.fixedInstances} /></div>
          <div className="result-elasticity-stats">
            <article><span>Fixed peak provisioning</span><strong>{result.elasticity.fixedInstances} instances</strong></article>
            <article><span>Over-provisioning waste</span><strong>{result.elasticity.wastePercentage}%</strong></article>
            <article><span>Estimated money saved</span><strong>₹{result.elasticity.moneySaved.toLocaleString("en-IN")}</strong><small>Compared with fixed provisioning for 24 hours</small></article>
            <article className={result.elasticity.slaBreachHours.length ? "result-breach" : "result-clear"}>
              <span>SLA breach hours</span>
              <strong>{result.elasticity.slaBreachHours.length
                ? result.elasticity.slaBreachHours.map((hour) => `${String(hour).padStart(2, "0")}:00`).join(", ")
                : "None"}</strong>
              <small>{result.elasticity.slaBreachHours.length
                ? "Available capacity could not meet traffic. The scale-up delay can contribute to these shortfalls."
                : "Available capacity met the simulated traffic every hour."}</small>
            </article>
          </div>
        </div>
        <details className="result-hourly">
          <summary>View required and available instances by hour</summary>
          <div className="table-wrap"><table><thead><tr><th>Hour</th><th>Traffic (RPS)</th><th>Needed</th><th>Available</th><th>Status</th></tr></thead>
            <tbody>{result.elasticity.hourly.map((hour) => <tr key={hour.hour}>
              <td>{String(hour.hour).padStart(2, "0")}:00</td><td>{hour.traffic}</td><td>{hour.needed}</td><td>{hour.available}</td>
              <td>{hour.breached ? <span className="breach-label">SLA breach</span> : <span className="ok-label">Within capacity</span>}</td>
            </tr>)}</tbody>
          </table></div>
        </details>
      </section>
      <p className="result-footnote">Estimate uses the fictional ABES rate card. Actual provider costs and capacity may differ.</p>
    </section>
  );
});

export default EstimateResults;
