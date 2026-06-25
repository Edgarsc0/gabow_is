export async function GET(request) {
  const lat = request.nextUrl.searchParams.get("lat");
  const lng = request.nextUrl.searchParams.get("lng");
  const query = request.nextUrl.searchParams.get("query");
  
  if (!query && (!lat || !lng)) {
    return Response.json({ error: "Se requiere 'query' o 'lat' y 'lng'" }, { status: 400 });
  }

  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_GEOCODING_API_KEY;
  let url = "";

  if (lat && lng) {
    url = `https://maps.googleapis.com/maps/api/geocode/json?latlng=${lat},${lng}&key=${apiKey}&language=es`;
  } else {
    url = `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(query)}&key=${apiKey}&language=es`;
  }

  const res = await fetch(url);
  if (!res.ok) {
    return Response.json({ error: `geocoding failed: ${res.status}` }, { status: 502 });
  }

  const data = await res.json();
  if (data.status !== "OK" || !data.results || data.results.length === 0) {
    // Para la búsqueda de texto, la app esperaba un array en data.results
    if (query) return Response.json({ results: [] });
    return Response.json({ error: "No results found" }, { status: 404 });
  }

  // Si es reverse geocoding (lat y lng), devolvemos el placeId del lugar más específico
  if (lat && lng) {
    const placeId = data.results[0].place_id;
    return Response.json({ placeId });
  }

  // Si es forward geocoding (query), devolvemos los resultados mapeados (para la barra de búsqueda)
  const mappedResults = data.results.map(r => ({
    placeId: r.place_id,
    name: r.formatted_address,
    lat: r.geometry.location.lat,
    lng: r.geometry.location.lng,
  }));
  
  return Response.json({ results: mappedResults });
}
