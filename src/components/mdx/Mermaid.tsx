"use client";

import { useEffect, useId, useState } from "react";

/**
 * Mermaid diagrammasi (flowchart, sequence, state ...).
 *   <Mermaid izoh="Buyruq yo‘li" chart={`
 *   flowchart LR
 *     A[Klaviatura] --> B[Terminal] --> C[bash]
 *   `} />
 * Mavzu (yorug‘/qorong‘i) avtomatik moslashadi.
 */
export function Mermaid({ chart, izoh }: { chart: string; izoh?: string }) {
  const id = "m" + useId().replace(/[^a-zA-Z0-9]/g, "");
  const [svg, setSvg] = useState("");
  const [dark, setDark] = useState(false);

  useEffect(() => {
    const el = document.documentElement;
    const update = () => setDark(el.classList.contains("dark"));
    update();
    const obs = new MutationObserver(update);
    obs.observe(el, { attributes: true, attributeFilter: ["class"] });
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const mermaid = (await import("mermaid")).default;
      mermaid.initialize({
        startOnLoad: false,
        theme: dark ? "dark" : "neutral",
        fontFamily: "var(--font-ui), sans-serif",
        securityLevel: "strict",
      });
      try {
        const { svg } = await mermaid.render(`${id}-${dark ? "d" : "l"}`, chart.trim());
        if (!cancelled) setSvg(svg);
      } catch (e) {
        if (!cancelled) setSvg(`<pre>Mermaid xatosi: ${String(e)}</pre>`);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [chart, dark, id]);

  return (
    <figure className="my-8 rounded-xl border border-line bg-surface p-4">
      <div
        className="flex min-h-24 justify-center overflow-x-auto [&_svg]:h-auto [&_svg]:max-w-full"
        dangerouslySetInnerHTML={{ __html: svg }}
      />
      {izoh && (
        <figcaption className="mt-3 text-center font-sans text-sm text-muted">
          {izoh}
        </figcaption>
      )}
    </figure>
  );
}
