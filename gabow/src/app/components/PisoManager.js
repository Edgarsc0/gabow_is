"use client";

import { useEffect, useState } from "react";
import { useBuildingShapes } from "../context/BuildingShapesContext";
import { createPiso, deletePiso, fetchPisos, updatePiso } from "../services/places";

// Controla los pisos de un edificio: cargar/crear/guardar. Los cuadros del piso activo
// viven en BuildingShapesContext (en memoria) hasta presionar "Guardar piso".
export default function PisoManager({ active, edificioId }) {
  const { shapes, loadShapes, clearShapes } = useBuildingShapes();
  const [pisos, setPisos] = useState([]);
  const [currentPisoId, setCurrentPisoId] = useState(null);
  const [nombre, setNombre] = useState("Piso 1");
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!active || !edificioId) return;
    fetchPisos(edificioId)
      .then((list) => {
        setPisos(list);
        const ultimo = list[list.length - 1];
        if (ultimo) {
          setCurrentPisoId(ultimo.id);
          setNombre(ultimo.nombre);
          loadShapes(ultimo.cuadros);
        } else {
          setCurrentPisoId(null);
          setNombre("Piso 1");
          clearShapes();
        }
      })
      .catch(() => {
        setPisos([]);
        setCurrentPisoId(null);
        setNombre("Piso 1");
        clearShapes();
      });
  }, [active, edificioId, clearShapes, loadShapes]);

  if (!active || !edificioId) return null;

  function handleAgregarPiso() {
    clearShapes();
    setCurrentPisoId(null);
    setNombre(`Piso ${pisos.length + 1}`);
  }

  function handleSeleccionarPiso(id) {
    const piso = pisos.find((p) => p.id === Number(id));
    if (!piso) return;
    setCurrentPisoId(piso.id);
    setNombre(piso.nombre);
    loadShapes(piso.cuadros);
  }

  async function handleGuardarPiso() {
    setSaving(true);
    try {
      const cuadros = shapes.map(({ id, lng, lat, width, height, rotation, text }) => ({
        id, lng, lat, width, height, rotation, text,
      }));
      if (currentPisoId) {
        const saved = await updatePiso(currentPisoId, { edificio: edificioId, nombre, cuadros });
        setPisos((prev) => prev.map((p) => (p.id === saved.id ? saved : p)));
      } else {
        const saved = await createPiso({ edificio: edificioId, nombre, cuadros });
        setPisos((prev) => [...prev, saved]);
        setCurrentPisoId(saved.id);
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleEliminarPiso() {
    if (!currentPisoId) return;
    if (!window.confirm(`¿Eliminar "${nombre}"? Esta acción no se puede deshacer.`)) return;
    setDeleting(true);
    try {
      await deletePiso(currentPisoId);
      const restantes = pisos.filter((p) => p.id !== currentPisoId);
      setPisos(restantes);
      const siguiente = restantes[restantes.length - 1];
      if (siguiente) {
        setCurrentPisoId(siguiente.id);
        setNombre(siguiente.nombre);
        loadShapes(siguiente.cuadros);
      } else {
        setCurrentPisoId(null);
        setNombre("Piso 1");
        clearShapes();
      }
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="absolute top-4 left-4 z-20 flex items-center gap-2 rounded-md bg-white p-2 shadow">
      <select
        value={currentPisoId ?? ""}
        onChange={(e) => (e.target.value ? handleSeleccionarPiso(e.target.value) : handleAgregarPiso())}
        className="rounded border border-gray-300 px-2 py-1 text-sm text-gray-900"
      >
        <option value="">Piso nuevo...</option>
        {pisos.map((p) => (
          <option key={p.id} value={p.id}>
            {p.nombre}
          </option>
        ))}
      </select>

      <input
        type="text"
        value={nombre}
        onChange={(e) => setNombre(e.target.value)}
        placeholder="Nombre del piso"
        className="w-28 rounded border border-gray-300 px-2 py-1 text-sm text-gray-900"
      />

      <button
        type="button"
        onClick={handleAgregarPiso}
        className="rounded-md bg-white px-3 py-1.5 text-sm font-medium text-gray-800 shadow-sm hover:bg-gray-50"
      >
        Agregar piso
      </button>

      <button
        type="button"
        onClick={handleGuardarPiso}
        disabled={saving}
        className="rounded-md bg-blue-600 px-3 py-1.5 text-sm font-medium text-white disabled:opacity-50"
      >
        {saving ? "Guardando..." : "Guardar piso"}
      </button>

      <button
        type="button"
        onClick={handleEliminarPiso}
        disabled={!currentPisoId || deleting}
        className="rounded-md bg-white px-3 py-1.5 text-sm font-medium text-red-600 shadow-sm hover:bg-red-50 disabled:opacity-40"
      >
        {deleting ? "Eliminando..." : "Eliminar piso"}
      </button>
    </div>
  );
}
