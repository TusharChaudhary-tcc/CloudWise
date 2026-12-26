"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import WorkspaceLoading from "@/components/WorkspaceLoading";
import PageBreadcrumbs from "@/components/PageBreadcrumbs";
import { SavedScenario } from "@/lib/types";

export default function ScenariosPage() {
  const [scenarios, setScenarios] = useState<SavedScenario[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [left, setLeft] = useState("");
  const [right, setRight] = useState("");
  const [shareMessage, setShareMessage] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<SavedScenario | null>(null);
  const [deleteError, setDeleteError] = useState("");
  const [deletingId, setDeletingId] = useState("");
  const deleteDialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = deleteDialogRef.current;
    if (!dialog) return;
    if (deleteTarget && !dialog.open) dialog.showModal();
    else if (!deleteTarget && dialog.open) dialog.close();
  }, [deleteTarget]);

  async function shareScenario(id: string) {
    const url = `${window.location.origin}/scenario/${id}`;
    try {
      await navigator.clipboard.writeText(url);
      setShareMessage("Share link copied to clipboard.");
    } catch {
      setShareMessage(`Copy this link: ${url}`);
    }
  }

  async function deleteScenario() {
    if (!deleteTarget || deletingId) return;
    const scenarioId = deleteTarget.id;
    setDeletingId(scenarioId);
    setDeleteError("");
    try {
      const response = await fetch(`/api/scenarios/${encodeURIComponent(scenarioId)}`, {
        method: "DELETE",
        credentials: "same-origin",
      });
      if (!response.ok) {
        let message = "Could not delete the scenario.";
        try {
          const data: unknown = await response.json();
          if (data && typeof data === "object" && "error" in data && typeof data.error === "string") {
            message = data.error;
          }
        } catch {
          // Keep the safe message when the server did not return JSON.
        }
        throw new Error(message);
      }
      setScenarios((current) => current.filter((scenario) => scenario.id !== scenarioId));
      setLeft((current) => current === scenarioId ? "" : current);
      setRight((current) => current === scenarioId ? "" : current);
      setDeleteTarget(null);
    } catch (caught) {
      setDeleteError(caught instanceof Error ? caught.message : "Could not delete the scenario.");
    } finally {
      setDeletingId("");
    }
  }

  useEffect(() => {
    fetch("/api/scenarios")
      .then(async (response) => ({ response, data: await response.json() }))
      .then(({ response, data }) => {
        if (!response.ok) throw new Error(data.error);
        setScenarios(data.scenarios);
      })
      .catch((caught) => setError(caught instanceof Error ? caught.message : "Could not load scenarios."))
      .finally(() => setLoading(false));
  }, []);

  const a = scenarios.find((item) => item.id === left);
  const b = scenarios.find((item) => item.id === right);

  if (loading) return <WorkspaceLoading status="Loading saved scenarios..." />;

  return (
    <main className="dashboard">
      <PageBreadcrumbs items={[{ label: "Scenario Comparison" }]} />
      <section className="hero"><div><p className="eyebrow">Scenario library</p><h1>Saved scenarios</h1><p>Open, share, or compare saved Neon-backed workload scenarios.</p></div></section>
      {error && <div className="panel error" role="alert"><strong>Could not load saved scenarios</strong><p>{error}</p><p>Check your Neon connection and try again. No sample or browser-only data is shown as saved.</p></div>}
      {!loading && !error && scenarios.length === 0 && <div className="panel state"><strong>No saved scenarios yet</strong><p>Build an estimate, then save it to Neon to keep and share it.</p><Link className="primary" href="/estimate">Create your first estimate</Link></div>}
      {scenarios.length > 0 && <>
        <section className="panel">
          <div className="panel-heading"><div><p className="eyebrow">Your library · Neon PostgreSQL</p><h2>{scenarios.length} saved scenario{scenarios.length === 1 ? "" : "s"}</h2><p className="section-lede">Saved workload data is available at its shareable scenario link.</p></div></div>
          {shareMessage && <div className="notice" role="status">{shareMessage}</div>}
          <div className="scenario-list">{scenarios.map((scenario) => (
            <article key={scenario.id}>
              <div className="scenario-card-top"><div><h3>{scenario.name}</h3><p>{scenario.createdAt ? new Date(scenario.createdAt).toLocaleString() : "Saved in Neon"}</p></div><span className="scenario-created">SAVED</span></div>
              <div className="scenario-meta"><span>{scenario.workload.users.toLocaleString("en-IN")} users</span><span>{Math.max(...scenario.workload.traffic).toLocaleString("en-IN")} peak RPS</span><span>{scenario.workload.trafficTemplate}</span><span>{scenario.recommendation.serviceModel} · {scenario.recommendation.deploymentModel}</span></div>
              <div className="scenario-actions"><Link className="primary" href={`/scenario/${scenario.id}`}>Open scenario <span aria-hidden="true">→</span></Link><button type="button" className="secondary" onClick={() => shareScenario(scenario.id)}>Share link</button><button type="button" className="scenario-delete-button" onClick={() => { setDeleteError(""); setDeleteTarget(scenario); }} disabled={Boolean(deletingId)} aria-label={`Delete ${scenario.name}`}>Delete</button></div>
            </article>
          ))}</div>
        </section>
        <section className="panel">
          <div className="panel-heading"><div><p className="eyebrow">Decision support</p><h2>Compare two scenarios</h2><p className="section-lede">Select two saved workloads to compare needs, recommended models, and monthly costs.</p></div></div>
          <div className="compare-selectors">
            <label>Scenario A<select value={left} onChange={(e) => setLeft(e.target.value)}><option value="">Select scenario</option>{scenarios.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
            <label>Scenario B<select value={right} onChange={(e) => setRight(e.target.value)}><option value="">Select scenario</option>{scenarios.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
          </div>
          {a && b && <div className="table-wrap compare-panel"><table><thead><tr><th>Metric</th><th>{a.name}</th><th>{b.name}</th></tr></thead><tbody>
            <tr><td>Users</td><td>{a.workload.users}</td><td>{b.workload.users}</td></tr>
            <tr><td>Peak RPS</td><td>{Math.max(...a.workload.traffic)}</td><td>{Math.max(...b.workload.traffic)}</td></tr>
            <tr><td>Service model</td><td>{a.recommendation.serviceModel}</td><td>{b.recommendation.serviceModel}</td></tr>
            <tr><td>Deployment model</td><td>{a.recommendation.deploymentModel}</td><td>{b.recommendation.deploymentModel}</td></tr>
            {a.costs.map((cost, i) => <tr key={cost.option}><td>{cost.option}</td><td>₹{cost.total.toLocaleString("en-IN")}</td><td>₹{b.costs[i].total.toLocaleString("en-IN")}</td></tr>)}
          </tbody></table></div>}
        </section>
      </>}
      <dialog
        ref={deleteDialogRef}
        className="scenario-delete-dialog"
        aria-labelledby="delete-scenario-title"
        aria-describedby="delete-scenario-description"
        onCancel={(event) => {
          event.preventDefault();
          if (!deletingId) setDeleteTarget(null);
        }}
      >
        <p className="eyebrow">Permanent action</p>
        <h2 id="delete-scenario-title">Delete saved scenario?</h2>
        <p id="delete-scenario-description">
          {deleteTarget ? `“${deleteTarget.name}” will be permanently deleted. This cannot be undone, and its public share link will stop working.` : ""}
        </p>
        {deleteError && <p className="error" role="alert">{deleteError}</p>}
        <div className="scenario-delete-actions">
          <button type="button" className="secondary" onClick={() => setDeleteTarget(null)} disabled={Boolean(deletingId)}>Cancel</button>
          <button type="button" className="scenario-delete-confirm" onClick={() => void deleteScenario()} disabled={!deleteTarget || Boolean(deletingId)} aria-busy={Boolean(deletingId)}>
            {deletingId ? "Deleting..." : "Delete permanently"}
          </button>
        </div>
      </dialog>
    </main>
  );
}
