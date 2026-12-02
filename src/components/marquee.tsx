const items = [
  "Plant powered",
  "Marula",
  "Cruelty-free",
  "Baobab",
  "Kind to every skin tone",
  "Rooibos",
  "No parabens",
  "Shea",
];

/** Slow, endlessly drifting strip of brand values. Pauses on hover. */
export function Marquee() {
  const row = (hidden?: boolean) => (
    <ul className="flex shrink-0 items-center" aria-hidden={hidden}>
      {items.map((item, i) => (
        <li key={item} className="flex items-center">
          <span className={`px-8 text-3xl tracking-tight sm:text-5xl ${i % 2 ? "font-serif italic" : ""}`}>
            {item}
          </span>
          <span className="text-xl text-sage-deep">✦</span>
        </li>
      ))}
    </ul>
  );

  return (
    <section className="group overflow-hidden py-14 sm:py-20" aria-label="What ivhu stands for">
      <div className="animate-marquee flex w-max group-hover:[animation-play-state:paused]">
        {row()}
        {row(true)}
      </div>
    </section>
  );
}
