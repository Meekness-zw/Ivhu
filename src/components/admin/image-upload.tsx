"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { uploadImage } from "@/app/admin/actions";
import { Spinner } from "./ui";

/** Shrinks large photos in the browser so uploads stay fast and under the size limit. */
export async function compress(file: File, maxSide = 2000, quality = 0.86): Promise<File> {
  if (!file.type.startsWith("image/") || file.type === "image/gif") return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
    if (scale === 1 && file.size < 1_500_000) return file;
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/webp", quality));
    if (!blob) return file;
    return new File([blob], file.name.replace(/\.[^.]+$/, "") + ".webp", { type: "image/webp" });
  } catch {
    return file;
  }
}

type Props = {
  /** Hidden input name, so the URL is submitted with the surrounding form. */
  name?: string;
  value: string | null | undefined;
  onChange: (url: string | null) => void;
  folder: "products" | "categories" | "brands" | "homepage";
  label?: string;
  aspect?: string;
  emptyHint?: string;
};

export function ImageUpload({ name, value, onChange, folder, label = "Photo", aspect = "aspect-[4/5]", emptyHint }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);

  async function handle(file: File | undefined) {
    if (!file) return;
    setError(null);
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append("file", await compress(file));
      fd.append("folder", folder);
      const res = await uploadImage(fd);
      if (res.ok) onChange(res.url);
      else setError(res.message);
    } catch {
      setError("Upload failed. Check your connection and try again.");
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  return (
    <div>
      <span className="mb-1.5 block text-sm">{label}</span>
      {name && <input type="hidden" name={name} value={value ?? ""} />}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          handle(e.dataTransfer.files[0]);
        }}
        className={`group relative overflow-hidden rounded-2xl ring-1 transition ${aspect} ${
          dragging ? "bg-mist ring-2 ring-sage" : "bg-cream/70 ring-black/5"
        }`}
      >
        {value ? (
          <Image src={value} alt="" fill sizes="320px" className="object-cover" />
        ) : (
          <button
            type="button"
            onClick={() => input.current?.click()}
            className="absolute inset-0 flex flex-col items-center justify-center gap-1 p-4 text-center text-sm text-stone transition hover:text-ink"
          >
            <span className="grid size-10 place-items-center rounded-full bg-white text-xl text-ink">+</span>
            <span>Drop a photo or click to upload</span>
            {emptyHint && <span className="text-xs">{emptyHint}</span>}
          </button>
        )}

        {busy && (
          <div className="absolute inset-0 grid place-items-center bg-white/70 backdrop-blur-sm">
            <span className="flex items-center gap-2 text-sm">
              <Spinner /> Uploading…
            </span>
          </div>
        )}

        {value && !busy && (
          <div className="absolute inset-x-2 bottom-2 flex gap-2 opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100">
            <button
              type="button"
              onClick={() => input.current?.click()}
              className="flex-1 rounded-full bg-white/90 px-3 py-2 text-xs backdrop-blur hover:bg-white"
            >
              Replace
            </button>
            <button
              type="button"
              onClick={() => onChange(null)}
              className="rounded-full bg-white/90 px-3 py-2 text-xs text-[#8a3b22] backdrop-blur hover:bg-white"
            >
              Remove
            </button>
          </div>
        )}
      </div>
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/avif"
        className="sr-only"
        onChange={(e) => handle(e.target.files?.[0])}
      />
      {error && <p className="mt-2 text-xs text-[#8a3b22]">{error}</p>}
    </div>
  );
}
