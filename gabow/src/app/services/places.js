export async function fetchLugar(slug) {
  const res = await fetch(`/api/lugares/${slug}`);
  if (!res.ok) throw new Error(`lugar failed: ${res.status}`);
  return res.json();
}

export async function fetchPisos(edificioId) {
  const res = await fetch(`/api/pisos?edificio=${edificioId}`);
  if (!res.ok) throw new Error(`pisos failed: ${res.status}`);
  return res.json();
}

// Todos los pisos de todos los edificios (sin filtrar) — usado para la búsqueda de salones en modo ESCOM.
export async function fetchAllPisos() {
  const res = await fetch(`/api/pisos`);
  if (!res.ok) throw new Error(`pisos failed: ${res.status}`);
  return res.json();
}

export async function createPiso({ edificio, nombre, cuadros }) {
  const res = await fetch(`/api/pisos`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ edificio, nombre, cuadros }),
  });
  if (!res.ok) throw new Error(`crear piso failed: ${res.status}`);
  return res.json();
}

export async function updatePiso(id, { edificio, nombre, cuadros }) {
  const res = await fetch(`/api/pisos/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ edificio, nombre, cuadros }),
  });
  if (!res.ok) throw new Error(`actualizar piso failed: ${res.status}`);
  return res.json();
}

export async function deletePiso(id) {
  const res = await fetch(`/api/pisos/${id}`, { method: "DELETE" });
  if (!res.ok) throw new Error(`eliminar piso failed: ${res.status}`);
}

