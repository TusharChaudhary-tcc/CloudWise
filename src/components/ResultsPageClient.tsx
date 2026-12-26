"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import EstimateResults from "@/components/EstimateResults";
import PageBreadcrumbs from "@/components/PageBreadcrumbs";
import WorkspaceLoading from "@/components/WorkspaceLoading";
import { EstimateSession, loadEstimateSession } from "@/lib/estimate-session";
import { saveWorkloadScenario } from "@/lib/scenario-client";

export default function ResultsPageClient() {
  const router = useRouter();
  const [session, setSession] = useState<EstimateSession | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [savedId, setSavedId] = useState("");
  const [saveError, setSaveError] = useState("");

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      try {
        const stored = loadEstimateSession();
        if (!stored) setError("No estimate is available in this browser session. Start by describing your workload.");
        else setSession(stored);
      } catch (caught) {
        setError(caught instanceof Error ? caught.message : "Could not restore the estimate.");
      } finally {
        setLoading(false);
      }
    });
    return () => window.cancelAnimationFrame(frame);
  }, []);

  async function saveScenario() {
    if (!session) return;
    setSaving(true);
    setSaveError("");
    try {
      setSavedId(await saveWorkloadScenario(session.workload));
    } catch (caught) {
      setSaveError(caught instanceof Error ? caught.message : "Could not save the scenario.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <WorkspaceLoading status="Preparing your estimate results..." />;
  if (!session) {
    return (
      <main className="dashboard">
        <PageBreadcrumbs items={[{ label: "Results" }]} />
        <section className="panel state">
          <strong>Estimate unavailable</strong>
          <p>{error}</p>
          <Link className="primary" href="/estimate">Start a workload estimate</Link>
        </section>
      </main>
    );
  }

  const workload = session.workload;
  const peakRps = Math.max(...workload.traffic);

  return (
    <main className="dashboard results-page">
      <PageBreadcrumbs items={[{ label: "Cost Estimator", href: "/estimate" }, { label: "Results" }]} />
      <section className="results-route-heading">
        <div><p className="eyebrow">{session.isDemo ? "Sample workload · demonstration only" : "Estimate complete"}</p><h1>{workload.name}</h1><p>Recommendations, monthly cost, and 24-hour capacity from your workload.</p></div>
        <div className="results-route-actions">
          <Link className="secondary" href="/estimate">Edit workload</Link>
          <button className="primary" type="button" onClick={() => void saveScenario()} disabled={saving} aria-busy={saving}>
            {saving && <span className="inline-spinner" aria-hidden="true" />}
            {saving ? "Saving..." : "Save scenario"}
          </button>
        </div>
      </section>
      <section className="workload-summary" aria-label="Workload summary">
        <div><span>Users</span><strong>{workload.users.toLocaleString("en-IN")}</strong></div>
        <div><span>Peak traffic</span><strong>{peakRps.toLocaleString("en-IN")} RPS</strong></div>
        <div><span>Storage</span><strong>{workload.storageGB.toLocaleString("en-IN")} GB</strong></div>
        <div><span>Outbound transfer</span><strong>{workload.transferGB.toLocaleString("en-IN")} GB/mo</strong></div>
      </section>
      {savedId && <p className="notice" role="status">Saved to Neon. <Link href={`/scenario/${savedId}`}>Open saved scenario →</Link></p>}
      {saveError && <p className="error" role="alert">{saveError}</p>}
      <EstimateResults
        result={session.result}
        isDemo={session.isDemo}
        closeLabel="Back to workload editor"
        onClose={() => router.push("/estimate")}
      />
      <div className="results-bottom-actions"><Link className="secondary" href="/estimate">← Edit workload</Link><Link className="text-button" href="/">Return home</Link></div>
    </main>
  );
}
