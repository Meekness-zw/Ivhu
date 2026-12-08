import { LeafHeartIcon, PureDropIcon, SkinTonesIcon, SprigIcon } from "./botanical-icons";
import { reveal } from "@/lib/reveal";

const values = [
  { icon: SprigIcon, title: "Plant powered", text: "African botanicals at the heart of every formula." },
  { icon: LeafHeartIcon, title: "Cruelty-free", text: "Never tested on animals, from start to shelf." },
  { icon: SkinTonesIcon, title: "Every skin tone", text: "Formulated with deeper skin tones in mind." },
  { icon: PureDropIcon, title: "No parabens", text: "Short, honest ingredient lists with nothing harsh." },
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
            <Icon width={40} height={40} className="shrink-0 text-moss transition duration-700 ease-out group-hover:-translate-y-0.5" />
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
