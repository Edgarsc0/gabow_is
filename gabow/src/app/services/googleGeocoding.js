export async function geocodeQuery(query) {
  if (!query.trim()) return [];

  const params = new URLSearchParams({ query });
  const res = await fetch(`/api/geocode?${params}`);
  if (!res.ok) throw new Error(`geocode failed: ${res.status}`);

  const data = await res.json();
  return data.results ?? [];
}
