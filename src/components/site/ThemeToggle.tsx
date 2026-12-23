"use client";

export function ThemeToggle() {
  const toggle = () => {
    const el = document.documentElement;
    const dark = el.classList.toggle("dark");
    try {
      localStorage.setItem("theme", dark ? "dark" : "light");
    } catch {}
  };
  return (
    <button
      onClick={toggle}
      aria-label="Yorug‘/qorong‘i rejim"
      title="Yorug‘/qorong‘i rejim"
      className="rounded-md px-2.5 py-1.5 text-muted hover:bg-surface-2 hover:text-ink"
    >
      <span className="dark:hidden">🌙</span>
      <span className="hidden dark:inline">☀️</span>
    </button>
  );
}
