const API_URL = process.env.API_URL || "http://localhost:9000";

export async function PUT(request, { params }) {
  const { id } = await params;
  const body = await request.json();

  const res = await fetch(`${API_URL}/api/places/pisos/${id}/`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    return Response.json({ error: `actualizar piso failed: ${res.status}` }, { status: res.status });
  }
  return Response.json(await res.json());
}

export async function DELETE(request, { params }) {
  const { id } = await params;

  const res = await fetch(`${API_URL}/api/places/pisos/${id}/`, { method: "DELETE" });
  if (!res.ok) {
    return Response.json({ error: `eliminar piso failed: ${res.status}` }, { status: res.status });
  }
  return new Response(null, { status: 204 });
}
