"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { importStarterCatalog, type ActionState } from "../actions";
import { Notice, Spinner } from "@/components/admin/ui";

export function ImportStarter() {
  const [pending, start] = useTransition();
  const [state, setState] = useState<ActionState>(null);
  const router = useRouter();

  return (
    <div className="space-y-3">
      <button
        onClick={() =>
          start(async () => {
            const res = await importStarterCatalog();
            setState(res);
            if (res?.ok) router.refresh();
          })
        }
        disabled={pending}
        className="inline-flex h-11 items-center gap-2 rounded-full bg-ink px-6 text-sm text-white hover:bg-ink-soft disabled:opacity-60"
      >
        {pending && <Spinner />}
        Import starter catalog
      </button>
      <Notice state={state} />
    </div>
  );
}
