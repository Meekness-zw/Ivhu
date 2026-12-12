import { CHANNELS, PAYMENTS } from "@/lib/sales";
import { handle, json } from "@/lib/auvryx-api";

/** GET /api/auvryx: what this read-only API offers. */
export async function GET(request: Request) {
  return handle(request, async () =>
    json({
      name: "Ivhu admin (read-only)",
      paging: "limit (default 20, max 50) and offset on every list; lists are newest first and include total and nextOffset",
      endpoints: {
        summary: "GET summary",
        products: "GET products?search=&brand=<brand id>&type=<product type id>&stock=in_stock|low|out|not_counted&status=live|hidden&best_seller=true&new=true, GET products/{id or url slug}",
        sales: `GET sales?search=<customer or notes>&month=YYYY-MM&from=YYYY-MM-DD&to=YYYY-MM-DD&channel=${CHANNELS.join("|")}&payment=${PAYMENTS.join("|")}&product=<product id>, GET sales/{id or 8-character reference}`,
        brands: "GET brands?search=, GET brands/{id}",
        productTypes: "GET product-types?search=, GET product-types/{id}",
      },
      notes: "Sales are recorded by the admin (the website doesn't take online orders yet). There are no customer accounts; a sale's customer is free text. Dates are UTC.",
    }),
  );
}
