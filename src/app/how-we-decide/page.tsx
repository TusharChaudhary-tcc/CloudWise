import Link from "next/link";
import PageBreadcrumbs from "@/components/PageBreadcrumbs";
import { SYSTEM_PARAMETERS as p } from "@/lib/config";
import { DEPLOYMENT_RULES, SERVICE_RULES } from "@/lib/recommendations";

const serviceModels = [
  { name: "IaaS", fullName: "Infrastructure as a Service", text: "Rent virtual computers and control their operating system. This offers flexibility, but you manage more of the setup." },
  { name: "PaaS", fullName: "Platform as a Service", text: "Bring your application code; the platform takes care of the server environment and can scale instances." },
  { name: "SaaS", fullName: "Software as a Service", text: "Use a complete application that is managed for you. The model in this estimator charges per user." },
];

const deployments = [
  { name: "Public Cloud", text: "A cloud provider hosts services that customers access over the internet. It is the default recommendation when campus-only storage is not required." },
  { name: "Private Cloud", text: "Infrastructure is reserved for one organization. CloudWise recommends it when data must remain on campus and neither external-capacity threshold is met." },
  { name: "Hybrid Cloud", text: "Combine campus infrastructure with public cloud. CloudWise recommends it with campus-only data and either 1,000 GB monthly transfer or 200 users." },
];

export default function HowWeDecidePage() {
  return (
    <main className="dashboard">
      <PageBreadcrumbs items={[{ label: "How We Decide" }]} />
      <section className="hero">
        <div><p className="eyebrow">Transparent by design</p><h1>How CloudWise decides</h1><p>Recommendations are rule-based, and every cost uses the same fictional ABES demo rate card.</p></div>
        <Link className="secondary" href="/estimate">Try an estimate <span aria-hidden="true">→</span></Link>
      </section>

      <section className="panel">
        <p className="eyebrow">01 · Understand the options</p><h2>Cloud models in plain language</h2>
        <p className="section-lede">A service model describes what you manage. A deployment model describes where the cloud runs.</p>
        <div className="terms-grid">{serviceModels.map((model) => <article key={model.name}><h3>{model.name} <span>· {model.fullName}</span></h3><p>{model.text}</p></article>)}</div>
        <div className="terms-grid">{deployments.map((model) => <article key={model.name}><h3>{model.name}</h3><p>{model.text}</p></article>)}</div>
      </section>

      <section className="grid-two">
        <article className="panel">
          <p className="eyebrow">02 · Service model rules</p><h2>How we select IaaS, PaaS, or SaaS</h2>
          <ol>{SERVICE_RULES.map((rule) => <li key={rule}>{rule}</li>)}</ol>
          <div className="rule-example"><strong>Example:</strong> If OS-level control is switched on, CloudWise recommends IaaS. Otherwise, 50 or more users leads to PaaS; fewer than 50 users leads to SaaS. These rules use the submitted answers.</div>
        </article>
        <article className="panel">
          <p className="eyebrow">03 · Deployment rules</p><h2>Where the workload should run</h2>
          <ol>{DEPLOYMENT_RULES.map((rule) => <li key={rule}>{rule}</li>)}</ol>
          <div className="rule-example"><strong>Example:</strong> With campus-only data and either 1,000 GB or more monthly transfer, or 200 or more users, CloudWise recommends Hybrid Cloud. If neither threshold is met it recommends Private Cloud; without campus-only data it defaults to Public Cloud.</div>
        </article>
      </section>

      <section className="panel">
        <p className="eyebrow">04 · Cost assumptions</p><h2>Five options, one consistent rate card</h2>
        <p className="section-lede">A 30-day month is 720 hours. Compute, storage, and outbound transfer appear separately for every option.</p>
        <div className="formula-grid">
          <article><h3>On-demand IaaS</h3><code>VM count × hourly price × 720</code><p>Small: ₹4/hour and 100 RPS. Medium: ₹8/hour and 200 RPS. Large: ₹16/hour and 400 RPS. The selected size must cover peak traffic.</p></article>
          <article><h3>Reserved IaaS</h3><code>On-demand compute × (1 - 40%)</code><p>Same selected VM capacity, charged for all 720 hours at a 40% discount.</p></article>
          <article><h3>PaaS</h3><code>Peak instances × ₹6/hour × 720</code><p>Each app instance is rated at 150 requests per second for this monthly comparison.</p></article>
          <article><h3>SaaS</h3><code>Users × ₹150 per user/month</code><p>The simplified rate card assumes unlimited application capacity.</p></article>
          <article><h3>On-premise</h3><code>₹240,000 ÷ 36 + ₹3,000/month</code><p>Large server equivalent, amortized over three years, plus monthly power and upkeep.</p></article>
          <article><h3>Storage + data transfer</h3><code>Storage GB × ₹2 + transfer GB × ₹5</code><p>Added to all five choices; cost components are never hidden.</p></article>
        </div>
      </section>

      <section className="grid-two">
        <article className="panel">
          <p className="eyebrow">05 · Elasticity math</p><h2>How the 24-hour simulation works</h2>
          <p><strong>Autoscaling</strong> means adding or removing application instances to match demand. The simulator plans instances at {p.elasticity.targetUtilization * 100}% target utilization:</p>
          <p><code>Required instances = ceiling(RPS ÷ (150 × 70%))</code></p>
          <p>At least one instance is available. Scale-up is limited by a one-hour delay: an instance requested during an hour only serves traffic from the next hour. This can cause an <strong>SLA breach</strong>—an hour when available capacity cannot serve incoming traffic.</p>
          <p>Fixed provisioning keeps enough instances for the busiest hour all day, which may leave spare capacity. Estimated savings compare the simulated 24-hour autoscaling cost with that fixed peak cost.</p>
        </article>
        <article className="panel">
          <p className="eyebrow">06 · Important limitations</p><h2>Use these figures as a comparison</h2>
          <p>This fictional educational model is not a cloud-provider quote. It excludes taxes, availability zones, support, backups, licensing, staffing, and real-provider network variations. In the simplified rate card, the monthly PaaS estimate uses peak traffic even though the separate elasticity simulation changes capacity hour by hour.</p>
          <p>Lowest cost alone does not determine the best architecture. Review data residency, control requirements, capacity, and the explanation attached to each recommendation.</p>
        </article>
      </section>
      <footer className="dashboard-footer"><span>Want to explore your own workload?</span><Link href="/estimate">Build an estimate →</Link></footer>
    </main>
  );
}
