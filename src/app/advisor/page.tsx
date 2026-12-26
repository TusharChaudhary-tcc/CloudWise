import type { Metadata } from "next";
import Link from "next/link";
import PageBreadcrumbs from "@/components/PageBreadcrumbs";
import { DEPLOYMENT_RULES, SERVICE_RULES } from "@/lib/recommendations";

export const metadata: Metadata = {
  title: "Cloud Model Advisor | CloudWise",
  description: "Learn how CloudWise recommends service and deployment models for a workload.",
};

const serviceModels = [
  { name: "IaaS", fullName: "Infrastructure as a Service", icon: "▦", fit: "Choose when you need control of the server and operating system.", responsibility: "You manage the operating system and application." },
  { name: "PaaS", fullName: "Platform as a Service", icon: "⌘", fit: "Choose when you want to deploy an app without managing its servers.", responsibility: "You manage the app; the platform manages server infrastructure." },
  { name: "SaaS", fullName: "Software as a Service", icon: "▤", fit: "Choose a complete provider-managed application.", responsibility: "The provider manages the application and infrastructure." },
];

const deploymentModels = [
  { name: "Public Cloud", detail: "Provider infrastructure shared across customers and reached over a network." },
  { name: "Private Cloud", detail: "Cloud infrastructure reserved for one organization, including on-campus setups." },
  { name: "Hybrid Cloud", detail: "A connected mix of private infrastructure and public cloud capacity." },
];

export default function AdvisorPage() {
  return (
    <main className="dashboard advisor-page">
      <PageBreadcrumbs items={[{ label: "Cloud Model Advisor" }]} />
      <section className="tool-page-hero">
        <div><p className="eyebrow">Cloud Model Advisor</p><h1>Choose what fits your workload.</h1><p>Service models describe what you manage. Deployment models describe where it runs.</p></div>
        <Link href="/estimate#advisor" className="primary">Get my recommendation <span aria-hidden="true">→</span></Link>
      </section>
      <section className="model-grid" aria-label="Cloud service models">
        {serviceModels.map((model) => (
          <article className="model-guide-card" key={model.name}>
            <span className="model-guide-icon" aria-hidden="true">{model.icon}</span>
            <p className="eyebrow">{model.fullName}</p><h2>{model.name}</h2>
            <p>{model.fit}</p><div className="model-responsibility"><strong>In short</strong><span>{model.responsibility}</span></div>
          </article>
        ))}
      </section>
      <section className="panel">
        <p className="eyebrow">Where does it run?</p><h2>Deployment models</h2>
        <div className="deployment-grid">{deploymentModels.map((model) => <article key={model.name}><h3>{model.name}</h3><p>{model.detail}</p></article>)}</div>
      </section>
      <section className="panel">
        <p className="eyebrow">Transparent recommendations</p><h2>Rules CloudWise applies</h2>
        <div className="advisor-rules">
          <article><h3>Service model</h3><ol>{SERVICE_RULES.map((rule) => <li key={rule}>{rule}</li>)}</ol><p>OS control and user count drive the current recommendation.</p></article>
          <article><h3>Deployment model</h3><ol>{DEPLOYMENT_RULES.map((rule) => <li key={rule}>{rule}</li>)}</ol><p>Campus residency and external capacity needs guide the placement.</p></article>
        </div>
        <div className="advisor-actions"><Link href="/estimate" className="primary">Describe my workload</Link><Link href="/how-we-decide" className="secondary">View full decision rules</Link></div>
      </section>
    </main>
  );
}
