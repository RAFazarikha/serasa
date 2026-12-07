export const dynamic = "force-dynamic";

/** Health check ringan untuk Docker/nginx: tidak menyentuh database atau layanan lain. */
export function GET() {
  return Response.json({ status: "ok" }, { headers: { "Cache-Control": "no-store" } });
}
