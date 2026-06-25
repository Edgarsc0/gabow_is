export async function fetchPlaceDetails(placeId) {
  if (!placeId) return null;

  const params = new URLSearchParams({ placeId });
  const res = await fetch(`/api/places?${params}`);
  if (!res.ok) throw new Error(`places failed: ${res.status}`);

  return res.json();
}

export async function fetchPlaceFromCoords(lat, lng) {
  const params = new URLSearchParams({ lat, lng });
  const res = await fetch(`/api/geocode?${params}`);
  if (!res.ok) throw new Error(`geocode failed: ${res.status}`);
  
  const data = await res.json();
  return data.placeId;
}
