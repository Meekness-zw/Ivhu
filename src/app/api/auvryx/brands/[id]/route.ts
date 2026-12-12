import { taxonomyEndpoints } from "@/lib/auvryx-api";

/** GET /api/auvryx/brands/{id}: one brand (id = its slug) with its products and stock. */
export async function GET(request: Request, ctx: RouteContext<"/api/auvryx/brands/[id]">) {
  return taxonomyEndpoints("brands", "brand").detail(request, (await ctx.params).id);
}
