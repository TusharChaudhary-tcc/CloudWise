"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import PageBreadcrumbs from "@/components/PageBreadcrumbs";
import WorkspaceLoading from "@/components/WorkspaceLoading";
import { isEstimateResult, loadEstimateSession, saveEstimateSession } from "@/lib/estimate-session";
import { saveWorkloadScenario } from "@/lib/scenario-client";
import { validateWorkload } from "@/lib/calculations";
import { TrafficTemplate, WorkloadInput } from "@/lib/types";

const templates: Record<TrafficTemplate, number[]> = {
  "College ERP": [40,35,30,30,35,50,80,120,180,220,200,190,170,160,175,210,260,300,240,180,130,90,65,50],
  "Food Delivery": [100,80,70,60,55,70,120,180,210,160,140,170,220,260,300,310,280,260,350,420,390,300,210,140],
  "Uniform Traffic": Array(24).fill(120),
  "Peak Hour Traffic": [60,55,50,45,50,70,100,140,180,200,220,250,260,250,240,230,260,320,500,620,480,300,180,90],
};

const templateDescriptions: Record<TrafficTemplate, string> = {
  "College ERP": "Class-time activity and peak usage.",
  "Food Delivery": "Lunch and dinner peaks.",
  "Uniform Traffic": "Steady usage throughout the day.",
  "Peak Hour Traffic": "High demand during selected hours.",
};

const trafficGroups = [
  { start: 0, name: "Night", range: "00:00–05:00" },
  { start: 6, name: "Morning", range: "06:00–11:00" },
  { start: 12, name: "Afternoon", range: "12:00–17:00" },
  { start: 18, name: "Evening", range: "18:00–23:00" },
];

const initialWorkload: WorkloadInput = {
  name: "College ERP demo",
  users: 800,
  traffic: templates["College ERP"],
  storageGB: 500,
  transferGB: 300,
  osControl: false,
  campusOnly: false,
  trafficTemplate: "College ERP",
};

type NumericField = "users" | "storageGB" | "transferGB";
type NumericDrafts = Record<NumericField, string>;

const initialNumericDrafts: NumericDrafts = {
  users: String(initialWorkload.users),
  storageGB: String(initialWorkload.storageGB),
  transferGB: String(initialWorkload.transferGB),
};

function numericDraftError(field: NumericField, value: string): string {
  if (value.trim() === "") {
    return field === "users" ? "Enter a user count." : "Enter a value.";
  }

  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return "Enter a valid number.";
  if (field === "users" && (!Number.isSafeInteger(parsed) || parsed < 1)) {
    return "Enter a whole number of at least 1.";
  }
  if (field !== "users" && parsed < 0) return "Enter 0 or more.";
  return "";
}

export default function WorkloadEstimator() {
  const router = useRouter();
  const [workload, setWorkload] = useState(initialWorkload);
  const [trafficValues, setTrafficValues] = useState(initialWorkload.traffic.map(String));
  const [numericValues, setNumericValues] = useState(initialNumericDrafts);
  const [trafficTouched, setTrafficTouched] = useState(Array(24).fill(false));
  const [numericTouched, setNumericTouched] = useState<Record<NumericField, boolean>>({
    users: false,
    storageGB: false,
    transferGB: false,
  });
  const [draftReady, setDraftReady] = useState(false);
  const [isDemo, setIsDemo] = useState(true);
  const [error, setError] = useState("");
  const [estimating, setEstimating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");
  const trafficInputRefs = useRef<Array<HTMLInputElement | null>>([]);
  const numericInputRefs = useRef<Partial<Record<NumericField, HTMLInputElement | null>>>({});

  const trafficPreview = trafficValues.map((value) => {
    const parsed = value.trim() === "" ? Number.NaN : Number(value);
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
  });
  const trafficPeak = Math.max(...trafficPreview);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      try {
        const session = loadEstimateSession();
        if (session) {
          setWorkload(session.workload);
          setTrafficValues(session.workload.traffic.map(String));
          setNumericValues({
            users: String(session.workload.users),
            storageGB: String(session.workload.storageGB),
            transferGB: String(session.workload.transferGB),
          });
          setIsDemo(session.isDemo);
        }
      } catch (caught) {
        setError(caught instanceof Error ? caught.message : "Could not restore the previous workload.");
      } finally {
        setDraftReady(true);
      }
    });
    return () => window.cancelAnimationFrame(frame);
  }, []);

  function updateWorkload(next: WorkloadInput) {
    setWorkload(next);
    markWorkloadEdited();
  }

  function markWorkloadEdited() {
    setIsDemo(false);
    setError("");
    setSaveMessage("");
  }

  function applyTemplate(template: TrafficTemplate) {
    const traffic = [...templates[template]];
    setTrafficValues(traffic.map(String));
    setTrafficTouched(Array(24).fill(false));
    updateWorkload({
      ...workload,
      trafficTemplate: template,
      traffic,
    });
  }

  function useSampleTraffic() {
    applyTemplate("College ERP");
  }

  function resetSelectedTemplate() {
    applyTemplate(workload.trafficTemplate);
  }

  function updateTrafficValue(hour: number, value: string) {
    setTrafficValues((current) => current.map((existing, index) => index === hour ? value : existing));
    markWorkloadEdited();
  }

  function updateNumericValue(field: NumericField, value: string) {
    setNumericValues((current) => ({ ...current, [field]: value }));
    markWorkloadEdited();
  }

  function getDraftWorkload(
    base: WorkloadInput,
    trafficDraft: string[],
    numericDraft: NumericDrafts
  ): WorkloadInput {
    return validateWorkload({
      ...base,
      users: numericDraft.users,
      storageGB: numericDraft.storageGB,
      transferGB: numericDraft.transferGB,
      traffic: trafficDraft,
    });
  }

  function findInvalidTrafficHour(values: string[]): number {
    return values.findIndex((value) => value.trim() === "" || !Number.isFinite(Number(value)) || Number(value) < 0);
  }

  function findInvalidNumericField(values: NumericDrafts): NumericField | null {
    return (Object.keys(values) as NumericField[]).find((field) => numericDraftError(field, values[field]) !== "") ?? null;
  }

  function tryDemo() {
    const demo = { ...initialWorkload, traffic: [...templates["College ERP"]] };
    setWorkload(demo);
    setTrafficValues(demo.traffic.map(String));
    setNumericValues(initialNumericDrafts);
    setTrafficTouched(Array(24).fill(false));
    setNumericTouched({ users: false, storageGB: false, transferGB: false });
    setIsDemo(true);
    setError("");
    setSaveMessage("");
    void runEstimate(demo, true);
  }

  async function runEstimate(input: WorkloadInput = workload, demo = false) {
    setError("");
    setSaveMessage("");
    setEstimating(true);
    try {
      const isCurrentDraft = input === workload;
      const values = isCurrentDraft ? trafficValues : input.traffic.map(String);
      const numbers = isCurrentDraft
        ? numericValues
        : {
            users: String(input.users),
            storageGB: String(input.storageGB),
            transferGB: String(input.transferGB),
          };
      const invalidIndex = findInvalidTrafficHour(values);
      if (invalidIndex !== -1) {
        const hour = `${String(invalidIndex).padStart(2, "0")}:00`;
        setTrafficTouched(Array(24).fill(true));
        setError(`Enter a valid, non-negative RPS value for ${hour}.`);
        requestAnimationFrame(() => trafficInputRefs.current[invalidIndex]?.focus());
        return;
      }
      const invalidNumber = findInvalidNumericField(numbers);
      if (invalidNumber) {
        setNumericTouched({ users: true, storageGB: true, transferGB: true });
        setError(numericDraftError(invalidNumber, numbers[invalidNumber]));
        requestAnimationFrame(() => numericInputRefs.current[invalidNumber]?.focus());
        return;
      }
      const validatedWorkload = getDraftWorkload(input, values, numbers);
      const response = await fetch("/api/estimate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validatedWorkload),
      });
      const data: unknown = await response.json();
      if (!response.ok) {
        const message = data && typeof data === "object" && "error" in data && typeof data.error === "string"
          ? data.error
          : "Estimate failed.";
        throw new Error(message);
      }
      if (!isEstimateResult(data)) throw new Error("The estimate service returned an invalid result.");
      saveEstimateSession({ workload: validatedWorkload, result: data, isDemo: demo });
      setIsDemo(demo);
      router.push("/results");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Estimate failed.");
    } finally {
      setEstimating(false);
    }
  }

  async function saveScenario() {
    setSaving(true);
    setSaveMessage("");
    try {
      const invalidIndex = findInvalidTrafficHour(trafficValues);
      if (invalidIndex !== -1) {
        const hour = `${String(invalidIndex).padStart(2, "0")}:00`;
        setTrafficTouched(Array(24).fill(true));
        throw new Error(`Enter a valid, non-negative RPS value for ${hour}.`);
      }
      const invalidNumber = findInvalidNumericField(numericValues);
      if (invalidNumber) {
        setNumericTouched({ users: true, storageGB: true, transferGB: true });
        throw new Error(numericDraftError(invalidNumber, numericValues[invalidNumber]));
      }
      const scenarioWorkload = getDraftWorkload(workload, trafficValues, numericValues);
      const id = await saveWorkloadScenario(scenarioWorkload);
      setIsDemo(false);
      setSaveMessage(`Scenario saved. Share this link: ${window.location.origin}/scenario/${id}`);
    } catch (caught) {
      setSaveMessage(caught instanceof Error ? caught.message : "Could not save scenario.");
    } finally {
      setSaving(false);
    }
  }

  if (!draftReady) return <WorkspaceLoading status="Restoring your workload..." />;

  return (
    <main className="dashboard estimator-page">
      <PageBreadcrumbs items={[{ label: "Cost Estimator" }]} />
      <section className="tool-page-hero">
        <div><p className="eyebrow">Shared workload workspace</p><h1>Estimate and simulate a cloud workload</h1><p>One workload powers your model recommendation, monthly costs, and 24-hour capacity simulation.</p></div>
        <div className="estimator-hero-actions">
          <Link className="secondary" href="/advisor">Explore cloud models <span aria-hidden="true">→</span></Link>
          <button className="text-button" type="button" onClick={tryDemo} disabled={estimating}>{estimating ? "Preparing demo..." : "Run College ERP demo"}</button>
        </div>
      </section>
      <nav className="workload-shortcuts" aria-label="Estimator sections">
        <a href="#workload">Workload basics</a><a href="#traffic">Traffic profile</a><a href="#advisor">Infrastructure needs</a>
      </nav>

      <section id="estimator" className="estimator-layout">
        <div className="panel form-panel">
          <div className="panel-heading">
            <div><p className="eyebrow">Workload estimator</p><h2>Tell us what you&apos;re building</h2></div>
            {isDemo && <span className="sample-tag">Sample workload</span>}
          </div>
          {isDemo && <div className="demo-callout" role="status">
            <span className="callout-icon" aria-hidden="true">✦</span>
            <div><strong>Sample workload — demonstration only</strong><p>Calculate this College ERP example with the real CloudWise engine, then edit any field to make it your own.</p></div>
            <button type="button" className="text-button" onClick={tryDemo}>Reset demo</button>
          </div>}

          <div className="form-section" id="workload">
            <div className="form-section-title"><span>01</span><div><h3>Workload basics</h3><p>Give this scenario a name and estimate its monthly footprint.</p></div></div>
            <div className="form-grid">
              <label>Scenario name
                <input value={workload.name} onChange={(e) => updateWorkload({ ...workload, name: e.target.value })} />
              </label>
              <label>Number of users
                <input ref={(element) => { numericInputRefs.current.users = element; }} type="number" min="1" step="1" value={numericValues.users} aria-invalid={numericTouched.users && numericDraftError("users", numericValues.users) !== ""} aria-describedby={numericTouched.users && numericDraftError("users", numericValues.users) ? "users-error" : undefined} onChange={(e) => updateNumericValue("users", e.target.value)} onBlur={() => setNumericTouched((current) => ({ ...current, users: true }))} />
                {numericTouched.users && numericDraftError("users", numericValues.users) && <small id="users-error" className="field-error">{numericDraftError("users", numericValues.users)}</small>}
                <small>People who use your application.</small>
              </label>
              <label>Storage <span className="label-unit">GB</span>
                <input ref={(element) => { numericInputRefs.current.storageGB = element; }} type="number" min="0" step="any" value={numericValues.storageGB} aria-invalid={numericTouched.storageGB && numericDraftError("storageGB", numericValues.storageGB) !== ""} aria-describedby={numericTouched.storageGB && numericDraftError("storageGB", numericValues.storageGB) ? "storage-error" : undefined} onChange={(e) => updateNumericValue("storageGB", e.target.value)} onBlur={() => setNumericTouched((current) => ({ ...current, storageGB: true }))} />
                {numericTouched.storageGB && numericDraftError("storageGB", numericValues.storageGB) && <small id="storage-error" className="field-error">{numericDraftError("storageGB", numericValues.storageGB)}</small>}
                <small>Space needed for files and application data.</small>
              </label>
              <label>Monthly outbound data transfer <span className="label-unit">GB</span>
                <input ref={(element) => { numericInputRefs.current.transferGB = element; }} type="number" min="0" step="any" value={numericValues.transferGB} aria-invalid={numericTouched.transferGB && numericDraftError("transferGB", numericValues.transferGB) !== ""} aria-describedby={numericTouched.transferGB && numericDraftError("transferGB", numericValues.transferGB) ? "transfer-error" : undefined} onChange={(e) => updateNumericValue("transferGB", e.target.value)} onBlur={() => setNumericTouched((current) => ({ ...current, transferGB: true }))} />
                {numericTouched.transferGB && numericDraftError("transferGB", numericValues.transferGB) && <small id="transfer-error" className="field-error">{numericDraftError("transferGB", numericValues.transferGB)}</small>}
                <small>Data sent from your cloud application to users.</small>
              </label>
            </div>
          </div>

          <div className="form-section" id="traffic">
            <div className="form-section-title"><span>02</span><div><h3>How much traffic does your application receive?</h3><p>Enter the requests received every second during each hour.</p></div></div>
            <aside className="rps-info" aria-labelledby="rps-info-title">
              <div className="rps-info-icon" aria-hidden="true">i</div>
              <div className="rps-info-content">
                <h4 id="rps-info-title">What does RPS mean?</h4>
                <p><strong>RPS means Requests Per Second.</strong> Enter 100 and CloudWise assumes 100 requests each second during that hour.</p>
                <div className="rps-examples"><span><strong>10 RPS</strong> = 10 requests every second</span><span><strong>100 RPS</strong> = 100 requests every second</span><span><strong>500 RPS</strong> = 500 requests every second</span></div>
              </div>
            </aside>
            <div className="template-hint"><span aria-hidden="true">✦</span><p><strong>Not sure? Start with a template.</strong> CloudWise fills all 24 hours. You can edit them anytime.</p></div>
            <fieldset className="template-fieldset"><legend>Start with a traffic template</legend>
              <div className="template-grid">
                {(Object.keys(templates) as TrafficTemplate[]).map((template) => (
                  <button key={template} type="button" aria-pressed={workload.trafficTemplate === template} className={workload.trafficTemplate === template ? "selected" : ""} onClick={() => applyTemplate(template)}>
                    <span>{template}</span><small>{templateDescriptions[template]}</small>
                  </button>
                ))}
              </div>
            </fieldset>
            <div className="traffic-actions">
              <button type="button" className="secondary" onClick={useSampleTraffic}>Use sample traffic</button>
              <button type="button" className="text-button" onClick={resetSelectedTemplate}>Reset to selected template</button>
            </div>
            <figure className="traffic-preview">
              <figcaption><span><strong>Traffic pattern preview</strong><small>Updates as you edit hourly values</small></span><span className="traffic-preview-peak">Peak <strong>{trafficPeak.toLocaleString("en-IN")} RPS</strong></span></figcaption>
              <div className="traffic-preview-bars" role="img" aria-label={`Traffic preview with 24 hours. Peak traffic ${trafficPeak} requests per second.`}>
                {trafficPreview.map((value, hour) => {
                  const maxTraffic = Math.max(1, trafficPeak);
                  const height = Math.max(3, (value / maxTraffic) * 100);
                  return <span key={hour} title={`${String(hour).padStart(2, "0")}:00 — ${value} RPS`} style={{ height: `${height}%` }} data-period={hour % 6 === 0 ? "start" : undefined} />;
                })}
              </div>
              <div className="traffic-preview-axis"><span>00:00</span><span>06:00</span><span>12:00</span><span>18:00</span><span>23:00</span></div>
            </figure>
            <fieldset className="traffic-fieldset"><legend>Edit hourly values <span>Requests per second (RPS)</span></legend>
              <div className="traffic-groups">
                {trafficGroups.map(({ start, name, range }) => (
                  <div className="traffic-group" key={start}>
                    <p><strong>{name}</strong><span>{range}</span></p>
                    <div className="traffic-grid">
                      {trafficValues.slice(start, start + 6).map((value, offset) => {
                        const hour = start + offset;
                        const hourLabel = `${String(hour).padStart(2, "0")}:00`;
                        const isInvalid = value.trim() === "" || !Number.isFinite(Number(value)) || Number(value) < 0;
                        return <label key={hour} title={`Traffic for ${hourLabel}. Enter requests received per second during this hour.`}>
                          <span>{hourLabel}</span>
                          <input ref={(element) => { trafficInputRefs.current[hour] = element; }} type="number" min="0" step="any" inputMode="decimal" aria-label={`${hourLabel} traffic in requests per second`} aria-invalid={trafficTouched[hour] && isInvalid} aria-describedby={trafficTouched[hour] && isInvalid ? `traffic-error-${hour}` : undefined} title={`Enter requests per second during ${hourLabel}`} value={value} onChange={(e) => updateTrafficValue(hour, e.target.value)} onBlur={() => setTrafficTouched((current) => current.map((touched, index) => index === hour || touched))} />
                          <small>RPS</small>
                          {trafficTouched[hour] && isInvalid && <small id={`traffic-error-${hour}`} className="field-error">Enter a valid number of 0 or more RPS.</small>}
                        </label>;
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </fieldset>
          </div>

          <div className="form-section" id="advisor">
            <div className="form-section-title"><span>03</span><div><h3>Infrastructure requirements</h3><p>These answers help guide your cloud model recommendation.</p></div></div>
            <div className="choice-grid">
              <fieldset className="choice-field"><legend>Do you need OS-level control?</legend><p>For example, installing or configuring the server operating system.</p>
                <div className="segmented-control">
                  <button type="button" aria-pressed={workload.osControl} className={workload.osControl ? "choice active" : "choice"} onClick={() => updateWorkload({ ...workload, osControl: true })}>Yes, I do</button>
                  <button type="button" aria-pressed={!workload.osControl} className={!workload.osControl ? "choice active" : "choice"} onClick={() => updateWorkload({ ...workload, osControl: false })}>No, I don&apos;t</button>
                </div>
              </fieldset>
              <fieldset className="choice-field"><legend>Must data remain on campus?</legend><p>Choose yes if rules require data to stay on local campus infrastructure.</p>
                <div className="segmented-control">
                  <button type="button" aria-pressed={workload.campusOnly} className={workload.campusOnly ? "choice active" : "choice"} onClick={() => updateWorkload({ ...workload, campusOnly: true })}>Yes, it must</button>
                  <button type="button" aria-pressed={!workload.campusOnly} className={!workload.campusOnly ? "choice active" : "choice"} onClick={() => updateWorkload({ ...workload, campusOnly: false })}>No requirement</button>
                </div>
              </fieldset>
            </div>
          </div>

          {error && <div className="error" role="alert">{error}</div>}
          <div className="actions">
            <button type="button" className="primary" onClick={() => void runEstimate()} disabled={estimating} aria-busy={estimating}>
              {estimating && <span className="inline-spinner" aria-hidden="true" />}
              <span role="status">{estimating ? "Calculating..." : "Calculate and view results"}</span>
              {!estimating && <span aria-hidden="true">→</span>}
            </button>
            <button type="button" className="secondary" onClick={saveScenario} disabled={saving} aria-busy={saving}>
              {saving && <span className="inline-spinner" aria-hidden="true" />}
              <span role="status">{saving ? "Saving scenario..." : "Save scenario"}</span>
            </button>
          </div>
          {saveMessage && <div className={saveMessage.startsWith("Scenario saved") ? "notice" : "error"} role="status">{saveMessage}</div>}
        </div>
      </section>

      <footer className="dashboard-footer"><span>CloudWise · Fictional ABES hackathon rate card</span><Link href="/how-we-decide">Explore the calculation rules →</Link></footer>
    </main>
  );
}
