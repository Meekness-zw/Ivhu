"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { uploadImage } from "@/app/admin/actions";
import { compress } from "./image-upload";
import { Spinner } from "./ui";

const MAX = 12;

/**
 * Extra product photos. Pick several at once; reorder with the arrows; "Main" swaps a photo
 * with the main one. Sends a hidden "images" field (JSON list of URLs) with the form.
 */
export function GalleryUpload({
  value,
  onChange,
  onMakeMain,
}: {
  value: string[];
  onChange: (urls: string[]) => void;
  /** Swap this photo with the main photo. */
  onMakeMain: (url: string) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(0);
  const [error, setError] = useState<string | null>(null);

  async function handle(files: FileList | null) {
    if (!files?.length) return;
    setError(null);
    const room = MAX - value.length;
    const picked = [...files].slice(0, room);
    if (files.length > room) setError(`Up to ${MAX} extra photos. The first ${room} were added.`);
    setBusy(picked.length);
    const uploaded: string[] = [];
    // One at a time keeps the order the photos were picked in.
    for (const file of picked) {
      try {
        const fd = new FormData();
        fd.append("file", await compress(file));
        fd.append("folder", "products");
        const res = await uploadImage(fd);
        if (res.ok) uploaded.push(res.url);
        else setError(res.message);
      } catch {
        setError("An upload failed. Check your connection and try again.");
      }
      setBusy((n) => n - 1);
    }
    onChange([...value, ...uploaded]);
    if (input.current) input.current.value = "";
  }

  const move = (i: number, by: number) => {
    const next = [...value];
    const [item] = next.splice(i, 1);
    next.splice(i + by, 0, item);
    onChange(next);
  };

  return (
    <div>
      <input type="hidden" name="images" value={JSON.stringify(value)} />
      <ul className="grid grid-cols-3 gap-2">
        {value.map((url, i) => (
          <li key={url} className="group relative aspect-[4/5] overflow-hidden rounded-xl bg-cream ring-1 ring-black/5">
            <Image src={url} alt={`Photo ${i + 2}`} fill sizes="120px" className="object-cover" />
            <div className="absolute inset-x-1 bottom-1 flex justify-between gap-1 opacity-0 transition group-focus-within:opacity-100 group-hover:opacity-100">
              <span className="flex gap-1">
                <IconButton label="Move earlier" disabled={i === 0} onClick={() => move(i, -1)}>
                  ‹
                </IconButton>
                <IconButton label="Move later" disabled={i === value.length - 1} onClick={() => move(i, 1)}>
                  ›
                </IconButton>
              </span>
              <IconButton label="Remove photo" onClick={() => onChange(value.filter((u) => u !== url))}>
                ×
              </IconButton>
            </div>
            <button
              type="button"
              onClick={() => onMakeMain(url)}
              className="absolute top-1 left-1 rounded-full bg-white/85 px-2 py-0.5 text-[10px] opacity-0 backdrop-blur transition group-focus-within:opacity-100 group-hover:opacity-100 hover:bg-moss hover:text-white"
            >
              Make main
            </button>
          </li>
        ))}
        {value.length < MAX && (
          <li>
            <button
              type="button"
              onClick={() => input.current?.click()}
              disabled={busy > 0}
              className="flex aspect-[4/5] w-full flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-sage/60 text-xs text-stone transition hover:bg-mist hover:text-moss disabled:opacity-60"
            >
              {busy > 0 ? (
                <>
                  <Spinner />
                  {busy} left…
                </>
              ) : (
                <>
                  <span className="text-xl leading-none">+</span>
                  Add photos
                </>
              )}
            </button>
          </li>
        )}
      </ul>
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/avif"
        multiple
        className="hidden"
        onChange={(e) => handle(e.target.files)}
      />
      <p className="mt-2 text-xs text-stone">
        {error ?? "Shown after the main photo. Hover a photo to reorder it, remove it or make it the main photo."}
      </p>
    </div>
  );
}

function IconButton({ label, disabled, onClick, children }: { label: string; disabled?: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className="grid size-6 place-items-center rounded-full bg-white/90 text-sm leading-none shadow-sm transition hover:bg-ink hover:text-white disabled:opacity-30"
    >
      {children}
    </button>
  );
}
