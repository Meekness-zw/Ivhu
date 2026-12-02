import { Drop, Heart, Leaf, Sparkle } from "./icons";
import { reveal } from "@/lib/reveal";

const values = [
  { icon: Leaf, title: "Plant powered", text: "African botanicals at the heart of every formula." },
  { icon: Heart, title: "Cruelty-free", text: "Never tested on animals, from start to shelf." },
  { icon: Sparkle, title: "Every skin tone", text: "Formulated with deeper skin tones in mind." },
  { icon: Drop, title: "No parabens", text: "Short, honest ingredient lists with nothing harsh." },
];

/** A calm, static row of brand promises. */
export function BrandValues() {
  return (
    <section className="px-3 pt-3 sm:px-5" aria-label="What ivhu stands for">
      <ul className="mx-auto grid max-w-[1400px] grid-cols-2 gap-3 lg:grid-cols-4">
        {values.map(({ icon: Icon, title, text }, i) => (
          <li
            key={title}
            {...reveal(i, 90)}
            className="group flex flex-col gap-4 rounded-[28px] bg-white p-6 ring-1 ring-black/[0.04] sm:flex-row sm:items-start sm:p-7"
          >
            <span className="grid size-12 shrink-0 place-items-center rounded-full bg-cream text-ink-soft transition duration-500 group-hover:bg-caramel group-hover:text-white">
              <Icon width={20} height={20} />
            </span>
            <div>
              <p className="text-lg tracking-tight">
                {i % 2 ? <span className="font-serif text-xl italic">{title}</span> : title}
              </p>
              <p className="mt-1 text-sm leading-snug text-stone">{text}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
