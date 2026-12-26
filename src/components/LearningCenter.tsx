"use client";

import { useMemo, useState } from "react";
import PageBreadcrumbs from "@/components/PageBreadcrumbs";

type Lesson = {
  id: string;
  title: string;
  summary: string;
  example: string;
  quiz: { question: string; options: string[]; answer: number; explanation: string };
};

const lessons: Lesson[] = [
  {
    id: "fundamentals",
    title: "Cloud computing fundamentals",
    summary: "Cloud computing lets you use computing, storage, and networking over a network instead of buying and maintaining every server yourself.",
    example: "A college can host its ERP online so students can access timetables from campus or home. The college still decides who can sign in and what data they can see.",
    quiz: { question: "What is a common reason to use cloud services?", options: ["Avoid maintaining all physical servers yourself", "Make every application free", "Remove the need to protect data"], answer: 0, explanation: "Cloud providers operate the underlying facilities; organizations still secure and manage their own applications and data." },
  },
  {
    id: "service-models",
    title: "Cloud service models",
    summary: "IaaS gives you server building blocks, PaaS gives you a managed app platform, and SaaS gives you a complete application.",
    example: "A team with custom operating-system needs may choose IaaS; a team shipping a web app may use PaaS; staff using hosted email use SaaS.",
    quiz: { question: "Which model gives you a complete provider-managed application?", options: ["IaaS", "PaaS", "SaaS"], answer: 2, explanation: "With SaaS, you use the finished application while the provider manages its platform and infrastructure." },
  },
  {
    id: "deployment-models",
    title: "Cloud deployment models",
    summary: "Public cloud uses provider infrastructure, private cloud is dedicated to one organization, and hybrid cloud connects private and public environments. Community clouds serve organizations with shared needs.",
    example: "A university might keep regulated student records on a private campus system and use public cloud for a public events site. Several research institutions could share a community cloud for joint projects.",
    quiz: { question: "Which model combines private infrastructure with public cloud services?", options: ["Public cloud", "Hybrid cloud", "Community cloud"], answer: 1, explanation: "Hybrid cloud connects private and public environments so they can work together." },
  },
  {
    id: "infrastructure",
    title: "Cloud infrastructure basics",
    summary: "Compute runs your application, storage keeps its data, and networking moves requests and responses. A region is a geographic area; availability zones are separate locations within a region.",
    example: "An online shop uses compute for its checkout, storage for product images, and networking to deliver pages to customers.",
    quiz: { question: "What does outbound data transfer usually describe?", options: ["Data sent from your cloud application to users", "Unused processor capacity", "The number of regions you own"], answer: 0, explanation: "Outbound transfer is data leaving the cloud, for example images and pages sent to visitors." },
  },
  {
    id: "costs",
    title: "Cloud cost and pricing",
    summary: "Bills can include compute time, storage, and data transfer. Pay-as-you-go charges for use; reserved capacity may cost less in exchange for a longer commitment.",
    example: "A food-delivery app may see higher compute and outbound transfer costs during a busy dinner rush. More stored order history also increases storage costs.",
    quiz: { question: "Why can a cloud bill rise unexpectedly?", options: ["A sudden traffic increase uses more capacity", "Cloud services never track usage", "Data transfer is always free"], answer: 0, explanation: "Higher traffic can require more compute, and more data sent to users can increase transfer charges." },
  },
  {
    id: "elasticity",
    title: "Scalability and elasticity",
    summary: "Vertical scaling makes one server larger. Horizontal scaling adds servers. Autoscaling adjusts capacity as demand changes; capacity planning helps keep enough resources ready.",
    example: "An enrollment portal can add app instances as registration traffic rises, then scale down when the rush passes. Scaling delays can leave a short capacity gap.",
    quiz: { question: "What does horizontal scaling do?", options: ["Adds more instances to share work", "Adds memory to one instance only", "Moves data to another campus"], answer: 0, explanation: "Horizontal scaling adds instances; vertical scaling increases the size of one instance." },
  },
  {
    id: "providers",
    title: "Choosing a cloud provider",
    summary: "AWS, Microsoft Azure, and Google Cloud offer broad cloud services. Compare regions, service fit, security and compliance, support, team experience, and total cost.",
    example: "A business already using Microsoft tools may value Azure integration, while another team may prioritize a region, service, or support plan available from a different provider.",
    quiz: { question: "What should an organization compare when choosing a provider?", options: ["Only the first advertised price", "Service fit, security, regions, support, and total cost", "The provider with the most colorful website"], answer: 1, explanation: "Provider choice depends on workload needs and the full operating picture, not one price or feature." },
  },
];

const models = {
  IaaS: { name: "Infrastructure as a Service", customer: "Manages the OS, app, and data", provider: "Manages physical servers and virtualization", example: "Build a custom server setup for a research lab." },
  PaaS: { name: "Platform as a Service", customer: "Manages the app and data", provider: "Also manages the OS and app platform", example: "Deploy a college portal without patching its servers." },
  SaaS: { name: "Software as a Service", customer: "Uses the app and manages its content", provider: "Manages the app, platform, and infrastructure", example: "Use a hosted learning-management application." },
};

const architectureExamples = {
  Education: { app: "Student portal", user: "Students & faculty", data: "Courses & records" },
  "E-commerce": { app: "Online store", user: "Shoppers & staff", data: "Products & orders" },
  "Food delivery": { app: "Ordering app", user: "Diners & couriers", data: "Menus & deliveries" },
  Business: { app: "Team workspace", user: "Employees", data: "Documents & tasks" },
};

const providerResources = [
  { provider: "AWS", site: "Official website", href: "https://aws.amazon.com/" },
  { provider: "AWS", site: "Pricing calculator", href: "https://calculator.aws/" },
  { provider: "Microsoft Azure", site: "Official website", href: "https://azure.microsoft.com/" },
  { provider: "Microsoft Azure", site: "Pricing calculator", href: "https://azure.microsoft.com/en-us/pricing/calculator/" },
  { provider: "Google Cloud", site: "Official website", href: "https://cloud.google.com/" },
  { provider: "Google Cloud", site: "Pricing calculator", href: "https://cloud.google.com/products/calculator" },
];

export default function LearningCenter() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number | null>>({});
  const [checkedLessons, setCheckedLessons] = useState<Set<string>>(new Set());
  const [activeModel, setActiveModel] = useState<keyof typeof models>("PaaS");
  const [architectureType, setArchitectureType] = useState<keyof typeof architectureExamples>("Education");
  const lesson = lessons[activeIndex];
  const selectedAnswer = selectedAnswers[lesson.id] ?? null;
  const isChecked = checkedLessons.has(lesson.id);
  const progress = useMemo(() => lessons.filter((item) => checkedLessons.has(item.id)).length, [checkedLessons]);
  const architecture = architectureExamples[architectureType];

  function checkAnswer() {
    if (selectedAnswer === null) return;
    setCheckedLessons((current) => {
      const next = new Set(current);
      if (selectedAnswer === lesson.quiz.answer) next.add(lesson.id);
      else next.delete(lesson.id);
      next.add(`checked:${lesson.id}`);
      return next;
    });
  }

  function retryAnswer() {
    setSelectedAnswers((current) => ({ ...current, [lesson.id]: null }));
    setCheckedLessons((current) => {
      const next = new Set(current);
      next.delete(`checked:${lesson.id}`);
      return next;
    });
  }

  const answeredCorrectly = selectedAnswer === lesson.quiz.answer && isChecked;
  const hasSubmitted = checkedLessons.has(`checked:${lesson.id}`);

  return (
    <main className="dashboard learning-page">
      <PageBreadcrumbs items={[{ label: "Explore Cloud" }]} />
      <section className="tool-page-hero learning-hero">
        <div><p className="eyebrow">Explore Cloud · Learning Center</p><h1>Cloud concepts, one clear step at a time.</h1><p>Seven short lessons with real-world examples and quick knowledge checks.</p></div>
        <div className="learning-progress" aria-label={`${progress} of ${lessons.length} lessons complete`}><strong>{progress}<span>/{lessons.length}</span></strong><span>lessons complete</span><div className="progress-track"><i style={{ width: `${(progress / lessons.length) * 100}%` }} /></div></div>
      </section>

      <div className="learning-layout">
        <nav className="lesson-nav" aria-label="Learning modules">
          <p className="eyebrow">Learning path</p>
          {lessons.map((item, index) => <button type="button" key={item.id} className={index === activeIndex ? "active" : ""} aria-current={index === activeIndex ? "step" : undefined} onClick={() => setActiveIndex(index)}>
            <span>{String.fromCharCode(65 + index)}</span><span>{item.title}</span>{checkedLessons.has(item.id) && <b aria-label="Quiz passed">✓</b>}
          </button>)}
        </nav>

        <div className="lesson-content">
          <article className="lesson-panel">
            <p className="eyebrow">LESSON {String(activeIndex + 1).padStart(2, "0")} / 07</p>
            <h2>{lesson.title}</h2>
            <p className="lesson-summary">{lesson.summary}</p>
            <div className="lesson-example"><span aria-hidden="true">✦</span><div><strong>Example</strong><p>{lesson.example}</p></div></div>

            {lesson.id === "service-models" && <section className="interactive-lesson" aria-labelledby="model-comparison-title">
              <h3 id="model-comparison-title">Who manages what?</h3><p>Choose a model to see the split.</p>
              <div className="model-tabs" role="tablist" aria-label="Service model comparison">
                {(Object.keys(models) as Array<keyof typeof models>).map((model) => <button key={model} type="button" role="tab" aria-selected={activeModel === model} onClick={() => setActiveModel(model)}>{model}</button>)}
              </div>
              <div className="model-comparison" role="tabpanel">
                <div><span>YOU MANAGE</span><strong>{models[activeModel].customer}</strong></div>
                <div><span>PROVIDER MANAGES</span><strong>{models[activeModel].provider}</strong></div>
                <p>{models[activeModel].example}</p>
              </div>
            </section>}

            {lesson.id === "infrastructure" && <section className="interactive-lesson" aria-labelledby="architecture-title">
              <div className="architecture-heading"><div><h3 id="architecture-title">Explore a cloud architecture</h3><p>A simple request path through an application.</p></div>
                <label htmlFor="architecture-example">Example
                  <select id="architecture-example" value={architectureType} onChange={(event) => setArchitectureType(event.target.value as keyof typeof architectureExamples)}>
                    {(Object.keys(architectureExamples) as Array<keyof typeof architectureExamples>).map((example) => <option key={example}>{example}</option>)}
                  </select>
                </label>
              </div>
              <div className="architecture-flow" aria-label={`${architecture.user} use ${architecture.app}, which reads ${architecture.data}`}>
                <div><span>◉</span><small>{architecture.user}</small></div><i aria-hidden="true">→</i>
                <div><span>⌁</span><small>Network</small></div><i aria-hidden="true">→</i>
                <div><span>▦</span><small>{architecture.app}</small></div><i aria-hidden="true">→</i>
                <div><span>◫</span><small>{architecture.data}</small></div>
              </div>
              <p className="architecture-note">A cloud architecture combines connected services; the exact design depends on the app, its data, and its traffic.</p>
            </section>}

            <section className="knowledge-check" aria-labelledby="quiz-title">
              <p className="eyebrow">Quick knowledge check</p><h3 id="quiz-title">{lesson.quiz.question}</h3>
              <div className="quiz-options">
                {lesson.quiz.options.map((option, index) => <button type="button" key={option} className={selectedAnswer === index ? "selected" : ""} aria-pressed={selectedAnswer === index} disabled={answeredCorrectly} onClick={() => setSelectedAnswers((current) => ({ ...current, [lesson.id]: index }))}>{option}</button>)}
              </div>
              {!hasSubmitted && <button className="primary" type="button" onClick={checkAnswer} disabled={selectedAnswer === null}>Check answer</button>}
              {hasSubmitted && <div className={answeredCorrectly ? "quiz-feedback correct" : "quiz-feedback incorrect"} role="status">
                <strong>{answeredCorrectly ? "Correct!" : "Not quite yet."}</strong><span>{lesson.quiz.explanation}</span>
                {!answeredCorrectly && <button type="button" className="text-button" onClick={retryAnswer}>Try again</button>}
              </div>}
            </section>
            <div className="lesson-pagination">
              <button className="secondary" type="button" onClick={() => setActiveIndex((index) => Math.max(0, index - 1))} disabled={activeIndex === 0}>← Previous</button>
              <span>{activeIndex + 1} of {lessons.length}</span>
              <button className="primary" type="button" onClick={() => setActiveIndex((index) => Math.min(lessons.length - 1, index + 1))} disabled={activeIndex === lessons.length - 1}>Next lesson →</button>
            </div>
          </article>
        </div>
      </div>

      <section className="panel resource-panel">
        <p className="eyebrow">Keep exploring</p><h2>Official provider resources</h2>
        <p className="resource-disclaimer">These links lead to provider sites and calculators. CloudWise does not purchase or provision services; our comparisons use the fictional ABES hackathon rate card, not provider prices.</p>
        <div className="provider-resources">{providerResources.map((resource) => <a key={`${resource.provider}-${resource.site}`} href={resource.href} target="_blank" rel="noopener noreferrer"><span>{resource.provider}</span><strong>{resource.site} ↗</strong><small>Official external provider resource</small></a>)}</div>
      </section>
    </main>
  );
}
