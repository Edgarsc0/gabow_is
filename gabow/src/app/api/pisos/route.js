const API_URL = process.env.API_URL || "http://localhost:9000";

export async function GET(request) {
  const edificioId = request.nextUrl.searchParams.get("edificio");
  const url = edificioId
    ? `${API_URL}/api/places/pisos/?edificio=${edificioId}`
    : `${API_URL}/api/places/pisos/`;

  const res = await fetch(url);
  if (!res.ok) {
    return Response.json({ error: `pisos failed: ${res.status}` }, { status: res.status });
  }
  return Response.json(await res.json());
}

export async function POST(request) {
  const body = await request.json();

  const res = await fetch(`${API_URL}/api/places/pisos/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    return Response.json({ error: `crear piso failed: ${res.status}` }, { status: res.status });
  }
  return Response.json(await res.json(), { status: 201 });
}
