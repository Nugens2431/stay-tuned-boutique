/** Thin scrolling offers strip above the header. Pauses on hover; static for reduced-motion users. */
export function OfferMarquee({ messages }: { messages: string[] }) {
  const items = messages.map((m) => m.trim()).filter(Boolean);
  if (!items.length) return null;
  // repeat so one copy is always wider than the screen, then render it twice for a seamless loop
  const run = Array.from({ length: Math.max(1, Math.ceil(6 / items.length)) }, () => items).flat();
  const Row = ({ hidden }: { hidden?: boolean }) => (
    <ul className="flex shrink-0 items-center" aria-hidden={hidden || undefined}>
      {run.map((m, i) => (
        <li key={i} className="flex items-center whitespace-nowrap px-6">
          <span className="mr-6 text-gold" aria-hidden>✦</span>{m}
        </li>
      ))}
    </ul>
  );
  return (
    <div className="group/marquee overflow-hidden bg-deep py-2 text-[11px] uppercase tracking-[0.18em] text-ivory/90" role="region" aria-label="Offers">
      <div className="flex w-max animate-marquee group-hover/marquee:[animation-play-state:paused]"
        style={{ ["--marquee-duration" as string]: `${Math.max(20, run.length * 6)}s` }}>
        <Row /><Row hidden />
      </div>
    </div>
  );
}
