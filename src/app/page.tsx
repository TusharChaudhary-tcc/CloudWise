import Link from "next/link";
import CloudNetworkGraphic from "@/components/CloudNetworkGraphic";

const services = [
  {
    href: "/advisor",
    number: "01",
    icon: "models",
    title: "Cloud Model Advisor",
    description: "Find a service and deployment model that fits your workload.",
    action: "Explore models",
  },
  {
    href: "/estimate",
    number: "02",
    icon: "cost",
    title: "Cloud Cost Estimator",
    description: "Compare five monthly infrastructure costs using one workload.",
    action: "Build an estimate",
  },
  {
    href: "/estimate#traffic",
    number: "03",
    icon: "elasticity",
    title: "Elasticity Simulator",
    description: "See how 24 hours of traffic affects capacity and SLA risk.",
    action: "Simulate traffic",
  },
  {
    href: "/scenarios",
    number: "04",
    icon: "compare",
    title: "Saved Scenarios & Workload Planning",
    description: "Save, share, and compare your workload scenarios.",
    action: "Open scenario library",
  },
  {
    href: "/learn",
    number: "05",
    icon: "learn",
    title: "Explore Cloud",
    description: "Learn cloud fundamentals through short lessons and quizzes.",
    action: "Open Learning Center",
  },
];

function ServiceIcon({ name }: { name: string }) {
  const shared = { fill: "none", stroke: "currentColor", strokeLinecap: "round" as const, strokeLinejoin: "round" as const, strokeWidth: 1.7 };
  if (name === "models") return <svg viewBox="0 0 32 32" aria-hidden="true"><path {...shared} d="M16 5 27 11v10l-11 6L5 21V11l11-6Z"/><path {...shared} d="m5 11 11 6 11-6M16 17v10m-5-15 10 12"/></svg>;
  if (name === "cost") return <svg viewBox="0 0 32 32" aria-hidden="true"><path {...shared} d="M7 8h18M7 16h18M7 24h18"/><circle {...shared} cx="12" cy="8" r="3"/><circle {...shared} cx="21" cy="16" r="3"/><circle {...shared} cx="15" cy="24" r="3"/></svg>;
  if (name === "elasticity") return <svg viewBox="0 0 32 32" aria-hidden="true"><path {...shared} d="M5 25V7m0 18h22M8 21l6-7 4 3 8-10"/><path {...shared} d="M20 7h6v6"/></svg>;
  if (name === "compare") return <svg viewBox="0 0 32 32" aria-hidden="true"><rect {...shared} x="5" y="6" width="9" height="20" rx="2"/><rect {...shared} x="18" y="6" width="9" height="20" rx="2"/><path {...shared} d="M8 11h3m-3 4h3m10-4h3m-3 4h3"/></svg>;
  return <svg viewBox="0 0 32 32" aria-hidden="true"><path {...shared} d="M6 8.5A2.5 2.5 0 0 1 8.5 6H26v19H8.5A2.5 2.5 0 0 0 6 27V8.5Z"/><path {...shared} d="M6 9h14m-10 5h11m-11 4h8"/></svg>;
}

export default function HomePage() {
  return (
    <main className="home-shell">
      <section className="home-hero">
        <div className="home-hero-copy">
          <p className="eyebrow">Cloud planning, made understandable</p>
          <h1>Welcome to CloudWise</h1>
          <p className="home-prompt">What would you like to accomplish today?</p>
          <p className="home-intro">Explore a cloud model, estimate a workload, simulate capacity, or learn the basics — all in one place.</p>
          <div className="home-rate-note"><span aria-hidden="true">✦</span> Educational comparison powered by the fictional ABES rate card. No cloud services are provisioned.</div>
        </div>
        <CloudNetworkGraphic />
      </section>

      <section className="service-section" aria-labelledby="services-title">
        <div className="service-section-heading">
          <div>
            <p className="eyebrow">Your cloud workspace</p>
            <h2 id="services-title">Choose where to start</h2>
          </div>
          <span>Five practical ways to plan and learn</span>
        </div>
        <div className="service-grid">
          {services.map((service) => (
            <Link href={service.href} key={service.number} className={`service-card service-card-${service.number}`} aria-label={`${service.title}: ${service.action}`}>
              <div className="service-card-top"><span className="service-icon"><ServiceIcon name={service.icon} /></span><span className="service-number">{service.number}</span></div>
              <h3>{service.title}</h3>
              <p>{service.description}</p>
              <span className="service-card-action">{service.action}<span aria-hidden="true">↗</span></span>
            </Link>
          ))}
        </div>
      </section>
      <footer className="home-footer">
        <span>CloudWise helps you make informed cloud decisions.</span>
        <Link href="/how-we-decide">See how recommendations work <span aria-hidden="true">→</span></Link>
        <span className="author-credit">Created by Tushar Chaudhary</span>
      </footer>
    </main>
  );
}
