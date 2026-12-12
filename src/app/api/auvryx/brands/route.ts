import { taxonomyEndpoints } from "@/lib/auvryx-api";

/** GET /api/auvryx/brands  ?search= &limit= &offset=   Each with product and stock counts. Newest first. */
export async function GET(request: Request) {
  return taxonomyEndpoints("brands", "brand").list(request);
}
