const API_URL = process.env.API_URL || "http://localhost:9000";

export async function GET(request, { params }) {
  const { slug } = await params;

  const res = await fetch(`${API_URL}/api/places/lugares/${slug}/`);
  if (!res.ok) {
    return Response.json({ error: `lugar failed: ${res.status}` }, { status: res.status });
  }

  return Response.json(await res.json());
}
