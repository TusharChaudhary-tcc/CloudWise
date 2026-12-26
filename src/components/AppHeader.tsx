"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import CloudWiseMark from "@/components/CloudWiseMark";
import ThemeToggle from "@/components/ThemeToggle";

const serviceLinks = [
  { href: "/advisor", label: "Cloud Model Advisor" },
  { href: "/estimate", label: "Cloud Cost Estimator" },
  { href: "/estimate#traffic", label: "Elasticity Simulator" },
  { href: "/scenarios", label: "Saved Scenarios / Workload Planning" },
];

export default function AppHeader() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const mobileToggleRef = useRef<HTMLButtonElement>(null);
  const serviceMenuRef = useRef<HTMLDetailsElement>(null);
  const isServiceActive = pathname.startsWith("/advisor") || pathname.startsWith("/estimate") || pathname.startsWith("/scenarios") || pathname.startsWith("/scenario/");

  useEffect(() => {
    function closeOnOutsideClick(event: PointerEvent) {
      if (serviceMenuRef.current && !serviceMenuRef.current.contains(event.target as Node)) {
        serviceMenuRef.current.open = false;
      }
      if (headerRef.current && !headerRef.current.contains(event.target as Node)) {
        setMobileOpen(false);
      }
    }

    function closeOnEscape(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      if (serviceMenuRef.current?.open) {
        serviceMenuRef.current.open = false;
        serviceMenuRef.current.querySelector("summary")?.focus();
      }
      if (mobileOpen) {
        setMobileOpen(false);
        mobileToggleRef.current?.focus();
      }
    }

    document.addEventListener("pointerdown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [mobileOpen]);

  return (
    <header className="topbar" ref={headerRef}>
      <Link href="/" className="brand" aria-label="CloudWise dashboard">
        <span className="brand-mark"><CloudWiseMark /></span>
        <span>CloudWise</span>
      </Link>
      <button
        ref={mobileToggleRef}
        type="button"
        className="mobile-nav-toggle"
        aria-expanded={mobileOpen}
        aria-controls="main-navigation"
        onClick={() => setMobileOpen((open) => !open)}
      >
        <span>{mobileOpen ? "Close" : "Menu"}</span>
        <span className="mobile-nav-toggle-icon" aria-hidden="true">{mobileOpen ? "×" : "☰"}</span>
      </button>
      <nav id="main-navigation" className={`primary-nav${mobileOpen ? " is-open" : ""}`} aria-label="Main navigation">
        <Link href="/" aria-current={pathname === "/" ? "page" : undefined} onClick={() => setMobileOpen(false)}>Home</Link>
        <details className="nav-services" ref={serviceMenuRef}>
          <summary aria-current={isServiceActive ? "page" : undefined} title="Open service links">
            Services <span aria-hidden="true">⌄</span>
          </summary>
          <div className="nav-services-menu">
            {serviceLinks.map(({ href, label }) => {
              const active = href === "/advisor" ? pathname.startsWith("/advisor")
                : href === "/scenarios" ? pathname.startsWith("/scenarios") || pathname.startsWith("/scenario/")
                  : pathname.startsWith("/estimate");
              return <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                onClick={(event) => {
                  event.currentTarget.closest("details")?.removeAttribute("open");
                  setMobileOpen(false);
                }}
              >
                {label}
              </Link>;
            })}
          </div>
        </details>
        <Link href="/learn" aria-current={pathname.startsWith("/learn") ? "page" : undefined} onClick={() => setMobileOpen(false)}>Learning Center</Link>
        <Link href="/how-we-decide" aria-current={pathname.startsWith("/how-we-decide") ? "page" : undefined} onClick={() => setMobileOpen(false)}>How We Decide</Link>
        <ThemeToggle />
      </nav>
    </header>
  );
}

export function AppHeaderFallback() {
  return (
    <header className="topbar">
      <Link href="/" className="brand" aria-label="CloudWise dashboard">
        <span className="brand-mark"><CloudWiseMark /></span>
        <span>CloudWise</span>
      </Link>
      <nav className="primary-nav primary-nav-fallback" aria-label="Main navigation">
        <Link href="/">Home</Link>
        <details className="nav-services">
          <summary>Services <span aria-hidden="true">⌄</span></summary>
          <div className="nav-services-menu">{serviceLinks.map(({ href, label }) => <Link key={href} href={href}>{label}</Link>)}</div>
        </details>
        <Link href="/learn">Learning Center</Link>
        <Link href="/how-we-decide">How We Decide</Link>
        <ThemeToggle />
      </nav>
    </header>
  );
}
