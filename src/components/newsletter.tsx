"use client";

import { useState } from "react";
import { ArrowRight } from "./icons";

export function Newsletter() {
  const [done, setDone] = useState(false);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        // TODO: connect to the client's email provider (Mailchimp, Klaviyo, etc.)
        setDone(true);
      }}
      className="flex w-full max-w-md items-center gap-2 rounded-full bg-white p-1.5 ring-1 ring-black/5"
    >
      {done ? (
        <p className="flex h-11 flex-1 items-center px-4 text-sm text-sage-deep">
          Welcome to ivhu — check your inbox ✦
        </p>
      ) : (
        <>
          <label htmlFor="newsletter-email" className="sr-only">
            Email address
          </label>
          <input
            id="newsletter-email"
            type="email"
            required
            placeholder="Your email address"
            className="h-11 min-w-0 flex-1 bg-transparent px-4 text-sm outline-none placeholder:text-stone"
          />
          <button
            type="submit"
            className="flex h-11 shrink-0 items-center gap-2 rounded-full bg-ink pr-1.5 pl-5 text-sm text-white transition hover:bg-ink-soft"
          >
            Join
            <span className="grid size-8 place-items-center rounded-full bg-white text-ink">
              <ArrowRight width={15} height={15} />
            </span>
          </button>
        </>
      )}
    </form>
  );
}
