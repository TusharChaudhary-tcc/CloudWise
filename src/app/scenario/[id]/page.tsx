import { notFound } from "next/navigation";
import { ensureScenarioTable, getSafeDatabaseErrorCode, isDatabaseConfigured } from "@/lib/db";
import ElasticityChart from "@/components/ElasticityChart";
import PageBreadcrumbs from "@/components/PageBreadcrumbs";
import { isValidScenarioId } from "@/lib/scenario-ownership";
import { SavedScenario } from "@/lib/types";

export const instant = false;

export default async function ScenarioPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isValidScenarioId(id)) notFound();
  let scenario: SavedScenario | null = null;
  let loadError = "";
  let found = true;
  try {
    const sql = await ensureScenarioTable();
    const rows = await sql`SELECT id::text, name, workload_input, recommendation_results, cost_comparison_results, elasticity_results, created_at FROM saved_scenarios WHERE id::text = ${id} LIMIT 1`;
    if (!rows.length) found = false;
    const row = rows[0];
    if (row) {
      scenario = {
        id: row.id as string, name: row.name as string, workload: row.workload_input as SavedScenario["workload"],
        recommendation: row.recommendation_results as SavedScenario["recommendation"], costs: row.cost_comparison_results as SavedScenario["costs"],
        elasticity: row.elasticity_results as SavedScenario["elasticity"], createdAt: row.created_at as unknown as string,
      };
    }
  } catch (error) {
    console.error("Scenario page retrieval failed.", {
      name: error instanceof Error ? error.name : "UnknownError",
      code: getSafeDatabaseErrorCode(error),
    });
    loadError = isDatabaseConfigured()
      ? "Could not load this saved scenario. Please try again later."
      : "Scenario sharing requires NEON_DATABASE_URL or DATABASE_URL configuration.";
  }

  if (loadError) return <main className="dashboard"><section className="panel error"><h1>Could not load scenario</h1><p>{loadError}</p></section></main>;
  if (!found || !scenario) notFound();

  return (
    <main className="dashboard">
        <PageBreadcrumbs items={[{ label: "Scenario Comparison", href: "/scenarios" }, { label: scenario.name }]} />
        <section className="hero"><div><p className="eyebrow">Saved database scenario</p><h1>{scenario.name}</h1><p>Created {new Date(scenario.createdAt).toLocaleString("en-IN")}</p></div></section>
        <section className="grid-two">
          <div className="panel"><p className="eyebrow">Workload</p><div className="details-grid"><div><span>Users</span><strong>{scenario.workload.users}</strong></div><div><span>Storage</span><strong>{scenario.workload.storageGB} GB</strong></div><div><span>Transfer</span><strong>{scenario.workload.transferGB} GB</strong></div><div><span>OS control</span><strong>{scenario.workload.osControl ? "Yes" : "No"}</strong></div><div><span>Campus only</span><strong>{scenario.workload.campusOnly ? "Yes" : "No"}</strong></div></div><h3>Hourly traffic</h3><div className="hourly-details">{scenario.workload.traffic.map((value, hour) => <span key={hour}>{hour}:00 · {value}</span>)}</div></div>
          <div className="panel recommendation"><p className="eyebrow">Recommendation</p><div className="recommendation-cards"><div><span>Service model</span><strong>{scenario.recommendation.serviceModel}</strong></div><div><span>Deployment model</span><strong>{scenario.recommendation.deploymentModel}</strong></div></div><ul>{scenario.recommendation.reasons.map((reason) => <li key={reason}>{reason}</li>)}</ul></div>
        </section>
        <section className="panel"><div className="panel-heading"><div><p className="eyebrow">Cost comparison</p><h2>Monthly totals</h2></div></div><div className="table-wrap"><table><thead><tr><th>Option</th><th>Compute</th><th>Storage</th><th>Transfer</th><th>Total</th></tr></thead><tbody>{scenario.costs.map((cost) => <tr key={cost.option}><td><strong>{cost.option}</strong></td><td>₹{cost.compute.toLocaleString("en-IN")}</td><td>₹{cost.storage.toLocaleString("en-IN")}</td><td>₹{cost.transfer.toLocaleString("en-IN")}</td><td><strong>₹{cost.total.toLocaleString("en-IN")}</strong></td></tr>)}</tbody></table></div></section>
        <section className="panel"><p className="eyebrow">24-hour elasticity</p><ElasticityChart data={scenario.elasticity.hourly} fixedInstances={scenario.elasticity.fixedInstances} /><div className="metric-grid"><div><span>Breach hours</span><strong>{scenario.elasticity.slaBreachHours.length ? scenario.elasticity.slaBreachHours.map((h) => `${h}:00`).join(", ") : "None"}</strong></div><div><span>Fixed instances</span><strong>{scenario.elasticity.fixedInstances}</strong></div><div><span>Money saved</span><strong>₹{scenario.elasticity.moneySaved.toLocaleString("en-IN")}</strong></div></div></section>
    </main>
  );
}
