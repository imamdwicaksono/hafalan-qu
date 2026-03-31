"use client";

import { useEffect, useState } from "react";

type NavigationItem = {
  href: string;
  label: string;
  shortLabel: string;
  caption: string;
};

function getIcon(id: string) {
  const commonProps = {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
    className: "nav-icon"
  };

  switch (id) {
    case "#overview":
      return (
        <svg {...commonProps}>
          <path d="M3 10.5 12 3l9 7.5" />
          <path d="M5.5 9.5V21h13V9.5" />
        </svg>
      );
    case "#progress":
      return (
        <svg {...commonProps}>
          <path d="M4 19h16" />
          <path d="M7 16V9" />
          <path d="M12 16V5" />
          <path d="M17 16v-3" />
        </svg>
      );
    case "#entry-form":
    case "#access":
      return (
        <svg {...commonProps}>
          <path d="M12 5v14" />
          <path d="M5 12h14" />
        </svg>
      );
    case "#entry-list":
    case "#setup":
      return (
        <svg {...commonProps}>
          <path d="M8 7h11" />
          <path d="M8 12h11" />
          <path d="M8 17h11" />
          <path d="M4 7h.01" />
          <path d="M4 12h.01" />
          <path d="M4 17h.01" />
        </svg>
      );
    default:
      return (
        <svg {...commonProps}>
          <circle cx="12" cy="12" r="8" />
        </svg>
      );
  }
}

export function AppNavigation({ items }: { items: NavigationItem[] }) {
  const [activeHref, setActiveHref] = useState(items[0]?.href ?? "");
  const [isCollapsed, setIsCollapsed] = useState(false);

  useEffect(() => {
    setActiveHref(items[0]?.href ?? "");
  }, [items]);

  useEffect(() => {
    const sectionIds = items.map((item) => item.href.replace("#", "")).filter(Boolean);
    const elements = sectionIds
      .map((id) => document.getElementById(id))
      .filter((element): element is HTMLElement => element instanceof HTMLElement);

    if (elements.length === 0) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const visibleEntries = entries
          .filter((entry) => entry.isIntersecting)
          .sort((left, right) => right.intersectionRatio - left.intersectionRatio);

        if (visibleEntries[0]?.target.id) {
          setActiveHref(`#${visibleEntries[0].target.id}`);
        }
      },
      {
        rootMargin: "-20% 0px -55% 0px",
        threshold: [0.2, 0.45, 0.7]
      }
    );

    elements.forEach((element) => observer.observe(element));

    const hash = window.location.hash;
    if (hash && items.some((item) => item.href === hash)) {
      setActiveHref(hash);
    }

    const handleHashChange = () => {
      if (window.location.hash) {
        setActiveHref(window.location.hash);
      }
    };

    window.addEventListener("hashchange", handleHashChange);

    return () => {
      observer.disconnect();
      window.removeEventListener("hashchange", handleHashChange);
    };
  }, [items]);

  return (
    <>
      <aside
        className={isCollapsed ? "app-sidebar is-collapsed" : "app-sidebar"}
        aria-label="Navigasi utama"
      >
        <div className="nav-shell">
          <div className="nav-header-row">
            <p className="nav-kicker">Navigasi</p>
            <button
              type="button"
              className="nav-toggle"
              onClick={() => setIsCollapsed((current) => !current)}
              aria-label={isCollapsed ? "Buka sidebar" : "Ciutkan sidebar"}
              aria-pressed={isCollapsed}
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                className="nav-icon"
              >
                {isCollapsed ? <path d="m9 18 6-6-6-6" /> : <path d="m15 18-6-6 6-6" />}
              </svg>
            </button>
          </div>
          <nav className="nav-list">
            {items.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className={item.href === activeHref ? "nav-link is-active" : "nav-link"}
                aria-current={item.href === activeHref ? "page" : undefined}
              >
                <span className="nav-link-head">
                  {getIcon(item.href)}
                  <span className="nav-label">{item.label}</span>
                </span>
                <span className="nav-caption">{item.caption}</span>
              </a>
            ))}
          </nav>
        </div>
      </aside>

      <nav className="mobile-bottom-nav" aria-label="Navigasi mobile">
        {items.map((item) => (
          <a
            key={item.href}
            href={item.href}
            className={item.href === activeHref ? "mobile-nav-link is-active" : "mobile-nav-link"}
            aria-current={item.href === activeHref ? "page" : undefined}
          >
            {getIcon(item.href)}
            <span className="mobile-nav-text">{item.shortLabel}</span>
          </a>
        ))}
      </nav>
    </>
  );
}