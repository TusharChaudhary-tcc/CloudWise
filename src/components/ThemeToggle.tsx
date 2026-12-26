"use client";

export default function ThemeToggle() {
  function toggleTheme() {
    const current = document.documentElement.dataset.theme;
    const next = current === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem("cloudwise-theme", next);
    } catch {
      // The current page still changes theme when storage is unavailable.
    }
  }

  return (
    <button
      type="button"
      className="theme-toggle"
      aria-label="Toggle light and dark theme"
      title="Toggle light and dark theme"
      onClick={toggleTheme}
    >
      <svg aria-hidden="true" viewBox="0 0 20 20" focusable="false">
        <circle cx="10" cy="10" r="3.3" />
        <path d="M10 1.5v2M10 16.5v2M18.5 10h-2M3.5 10h-2m14.51-6.01-1.42 1.42M5.41 14.59l-1.42 1.42m12.02 0-1.42-1.42M5.41 5.41 3.99 3.99" />
      </svg>
      <span>Theme</span>
    </button>
  );
}
