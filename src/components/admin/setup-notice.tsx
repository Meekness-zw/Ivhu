import { Panel } from "./ui";

/** Shown in the admin until Supabase keys are added. */
export function SetupNotice() {
  return (
    <Panel title="Connect your database" description="The store is showing the starter catalog. Connect Supabase to start editing.">
      <ol className="list-decimal space-y-3 pl-5 text-sm leading-relaxed text-ink-soft">
        <li>
          Create a free project at <span className="text-ink">supabase.com</span>.
        </li>
        <li>
          Open <span className="text-ink">SQL Editor</span>, paste the contents of{" "}
          <code className="rounded bg-cream px-1.5 py-0.5 text-xs">supabase/schema.sql</code> and click Run.
        </li>
        <li>
          In <span className="text-ink">Project Settings → API</span>, copy the Project URL and the{" "}
          <span className="text-ink">service_role</span> secret key into{" "}
          <code className="rounded bg-cream px-1.5 py-0.5 text-xs">.env.local</code> as{" "}
          <code className="rounded bg-cream px-1.5 py-0.5 text-xs">SUPABASE_URL</code> and{" "}
          <code className="rounded bg-cream px-1.5 py-0.5 text-xs">SUPABASE_SERVICE_ROLE_KEY</code>.
        </li>
        <li>Restart the server, come back here and click “Import starter catalog”.</li>
      </ol>
    </Panel>
  );
}

/** Shown until supabase/migrations/002_brands.sql has been run on an existing database. */
export function BrandsMigrationNotice() {
  return (
    <Panel title="One quick database update" description="Brands need a new table in Supabase. It only takes a minute and keeps all your products.">
      <ol className="list-decimal space-y-3 pl-5 text-sm leading-relaxed text-ink-soft">
        <li>
          In Supabase, open <span className="text-ink">SQL Editor → New query</span>.
        </li>
        <li>
          Paste the contents of{" "}
          <code className="rounded bg-cream px-1.5 py-0.5 text-xs">supabase/migrations/002_brands.sql</code> and click Run.
        </li>
        <li>Refresh this page. Your existing products are placed under the ivhu brand.</li>
      </ol>
    </Panel>
  );
}

/** Shown until supabase/migrations/003_inventory_sales.sql has been run. */
export function InventoryMigrationNotice() {
  return (
    <Panel
      title="Turn on inventory and sales"
      description="Stock counts and sales records need a quick database update. It keeps all your products."
    >
      <ol className="list-decimal space-y-3 pl-5 text-sm leading-relaxed text-ink-soft">
        <li>
          In Supabase, open <span className="text-ink">SQL Editor → New query</span>.
        </li>
        <li>
          Paste the contents of{" "}
          <code className="rounded bg-cream px-1.5 py-0.5 text-xs">supabase/migrations/003_inventory_sales.sql</code> and click Run.
        </li>
        <li>Refresh this page, then enter how many of each product you have in the new Stock column.</li>
      </ol>
    </Panel>
  );
}
