import { taxonomyEndpoints } from "@/lib/auvryx-api";

/** GET /api/auvryx/product-types/{id}: one product type (id = its slug) with its products and stock. */
export async function GET(request: Request, ctx: RouteContext<"/api/auvryx/product-types/[id]">) {
  return taxonomyEndpoints("categories", "category").detail(request, (await ctx.params).id);
}
