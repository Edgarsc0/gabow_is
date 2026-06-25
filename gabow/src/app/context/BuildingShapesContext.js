"use client";

import { createContext, useCallback, useContext, useState } from "react";

const BuildingShapesContext = createContext(null);

const DEFAULT_SIZE_METERS = 6;
const MIN_SIZE_METERS = 1;
const MAX_SIZE_METERS = 60;
const ROTATE_HANDLE_OFFSET_METERS = 3;

// r_t: radio medio de la Tierra (modelo esférico), igual que en proyecto_cg/presentation.tex.
const EARTH_RADIUS_M = 6371009;
// Arco de un grado de meridiano: l = r_t * (pi/180), sección "Distancias del terreno en el Bounding Box".
const METERS_PER_DEGREE = EARTH_RADIUS_M * (Math.PI / 180);

function metersToLngLat(centerLng, centerLat, dx, dy) {
  const deltaLat = dy / METERS_PER_DEGREE;
  const deltaLng = dx / (METERS_PER_DEGREE * Math.cos((centerLat * Math.PI) / 180));
  return [centerLng + deltaLng, centerLat + deltaLat];
}

function lngLatToMeters(centerLng, centerLat, lng, lat) {
  const dLat = lat - centerLat;
  const dLng = lng - centerLng;
  const dy = dLat * METERS_PER_DEGREE;
  const dx = dLng * METERS_PER_DEGREE * Math.cos((centerLat * Math.PI) / 180);
  return [dx, dy];
}

function normalizeDeg(deg) {
  return ((deg % 360) + 360) % 360;
}

function clampSize(value) {
  return Math.min(MAX_SIZE_METERS, Math.max(MIN_SIZE_METERS, value));
}

// Rota un punto local (x = este, y = norte, metros) por rotationDeg (sentido horario).
function rotateLocal(x, y, rotationDeg) {
  const rad = (rotationDeg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  return [x * cos - y * sin, x * sin + y * cos];
}

// Esquinas de un rectángulo centrado en (lng, lat), ancho/alto en metros, rotado rotationDeg.
export function rectCoordsAround(lng, lat, width, height, rotationDeg) {
  const halfW = width / 2;
  const halfH = height / 2;
  const localCorners = [
    [-halfW, -halfH],
    [halfW, -halfH],
    [halfW, halfH],
    [-halfW, halfH],
  ];
  const ring = localCorners.map(([x, y]) => {
    const [rx, ry] = rotateLocal(x, y, rotationDeg);
    return metersToLngLat(lng, lat, rx, ry);
  });
  ring.push(ring[0]);
  return ring;
}

// Punto del manejador de rotación: justo "arriba" del rectángulo, siguiendo su rotación actual.
export function getRotateHandleLngLat(shape) {
  const dist = shape.height / 2 + ROTATE_HANDLE_OFFSET_METERS;
  const [rx, ry] = rotateLocal(0, dist, shape.rotation);
  return metersToLngLat(shape.lng, shape.lat, rx, ry);
}

// Punto del manejador de borde ("east" | "west" | "north" | "south") para redimensionar
// ancho (east/west) o alto (north/south) de forma independiente.
export function getEdgeHandleLngLat(shape, edge) {
  const halfW = shape.width / 2;
  const halfH = shape.height / 2;
  const local = { east: [halfW, 0], west: [-halfW, 0], north: [0, halfH], south: [0, -halfH] }[edge];
  const [rx, ry] = rotateLocal(local[0], local[1], shape.rotation);
  return metersToLngLat(shape.lng, shape.lat, rx, ry);
}

export function BuildingShapesProvider({ children }) {
  const [shapes, setShapes] = useState([]);
  const [mode, setModeState] = useState(null); // null | "add" | "move" | "resize" | "rotate"
  const [editingId, setEditingId] = useState(null);
  const [renamingId, setRenamingId] = useState(null);
  const [clipboard, setClipboard] = useState(null); // { width, height, rotation, text } | null

  const recompute = useCallback((shape) => ({
    ...shape,
    coordinates: rectCoordsAround(shape.lng, shape.lat, shape.width, shape.height, shape.rotation),
  }), []);

  const setMode = useCallback((next) => {
    setModeState((prev) => (prev === next ? null : next));
  }, []);

  // Selecciona un cuadrado (para mover/redimensionar/rotar/borrar) sin abrir el input de texto.
  const selectShape = useCallback((id) => {
    setEditingId(id);
    setRenamingId((current) => (current === id ? current : null));
  }, []);

  const addShape = useCallback((lng, lat) => {
    const id = `shape-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setShapes((prev) => [
      ...prev,
      recompute({ id, lng, lat, width: DEFAULT_SIZE_METERS, height: DEFAULT_SIZE_METERS, rotation: 0, text: "" }),
    ]);
    setEditingId(id);
    setRenamingId(id);
    setModeState(null); // sale de modo "add" tras crear uno, evita seguir agregando con cada clic
    return id;
  }, [recompute]);

  // Copia ancho/alto/rotación/texto de un cuadrado al portapapeles (en memoria).
  const copyShape = useCallback((id) => {
    setShapes((prev) => {
      const shape = prev.find((s) => s.id === id);
      if (shape) {
        setClipboard({ width: shape.width, height: shape.height, rotation: shape.rotation, text: shape.text });
      }
      return prev;
    });
  }, []);

  // Crea un cuadrado nuevo en (lng, lat) con los valores del portapapeles, listo para renombrar.
  const pasteShape = useCallback((lng, lat) => {
    if (!clipboard) return null;
    const id = `shape-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setShapes((prev) => [
      ...prev,
      recompute({
        id,
        lng,
        lat,
        width: clipboard.width,
        height: clipboard.height,
        rotation: clipboard.rotation,
        text: clipboard.text,
      }),
    ]);
    setEditingId(id);
    setRenamingId(id);
    setModeState(null);
    return id;
  }, [clipboard, recompute]);

  const setShapeText = useCallback((id, text) => {
    setShapes((prev) => prev.map((s) => (s.id === id ? { ...s, text } : s)));
  }, []);

  const moveShape = useCallback((id, lng, lat) => {
    setShapes((prev) => prev.map((s) => (s.id === id ? recompute({ ...s, lng, lat }) : s)));
  }, [recompute]);

  // Esquina arrastrada (handleIndex 0-3): escala ancho y alto juntos (mantiene proporción), rotación fija.
  const resizeShapeFromCorner = useCallback((id, handleIndex, lng, lat) => {
    setShapes((prev) =>
      prev.map((s) => {
        if (s.id !== id) return s;
        const [dx, dy] = lngLatToMeters(s.lng, s.lat, lng, lat);
        const dist = Math.sqrt(dx * dx + dy * dy);
        const halfDiag = Math.sqrt((s.width / 2) ** 2 + (s.height / 2) ** 2) || 1;
        const scale = dist / halfDiag;
        return recompute({ ...s, width: clampSize(s.width * scale), height: clampSize(s.height * scale) });
      })
    );
  }, [recompute]);

  // Manejador de borde "east"/"west": cambia solo el ancho (alargar/acortar horizontalmente).
  const resizeShapeWidth = useCallback((id, lng, lat) => {
    setShapes((prev) =>
      prev.map((s) => {
        if (s.id !== id) return s;
        const [dx, dy] = lngLatToMeters(s.lng, s.lat, lng, lat);
        const [ux, uy] = rotateLocal(1, 0, s.rotation);
        const projection = dx * ux + dy * uy;
        return recompute({ ...s, width: clampSize(Math.abs(projection) * 2) });
      })
    );
  }, [recompute]);

  // Manejador de borde "north"/"south": cambia solo el alto.
  const resizeShapeHeight = useCallback((id, lng, lat) => {
    setShapes((prev) =>
      prev.map((s) => {
        if (s.id !== id) return s;
        const [dx, dy] = lngLatToMeters(s.lng, s.lat, lng, lat);
        const [ux, uy] = rotateLocal(0, 1, s.rotation);
        const projection = dx * ux + dy * uy;
        return recompute({ ...s, height: clampSize(Math.abs(projection) * 2) });
      })
    );
  }, [recompute]);

  // Manejador de rotación arrastrado: solo cambia rotación, tamaño se mantiene fijo.
  const rotateShapeFromHandle = useCallback((id, lng, lat) => {
    setShapes((prev) =>
      prev.map((s) => {
        if (s.id !== id) return s;
        const [dx, dy] = lngLatToMeters(s.lng, s.lat, lng, lat);
        const rotation = normalizeDeg((Math.atan2(dx, dy) * 180) / Math.PI);
        return recompute({ ...s, rotation });
      })
    );
  }, [recompute]);

  const removeShape = useCallback((id) => {
    setShapes((prev) => prev.filter((s) => s.id !== id));
    setEditingId((current) => (current === id ? null : current));
    setRenamingId((current) => (current === id ? null : current));
  }, []);

  // Reemplaza todos los cuadros (ej. al cargar un piso guardado). cuadros: [{id, lng, lat, width, height, rotation, text}]
  const loadShapes = useCallback((cuadros) => {
    setShapes(
      cuadros.map((c) =>
        recompute({
          ...c,
          width: c.width ?? c.size ?? DEFAULT_SIZE_METERS,
          height: c.height ?? c.size ?? DEFAULT_SIZE_METERS,
          text: c.text || "",
        })
      )
    );
    setEditingId(null);
    setRenamingId(null);
    setModeState(null);
  }, [recompute]);

  // Limpia el lienzo (ej. al empezar un piso nuevo o salir del edificio).
  const clearShapes = useCallback(() => {
    setShapes([]);
    setEditingId(null);
    setRenamingId(null);
    setModeState(null);
    setClipboard(null);
  }, []);

  return (
    <BuildingShapesContext.Provider
      value={{
        shapes,
        addShape,
        setShapeText,
        moveShape,
        resizeShapeFromCorner,
        resizeShapeWidth,
        resizeShapeHeight,
        rotateShapeFromHandle,
        removeShape,
        mode,
        setMode,
        editingId,
        setEditingId,
        selectShape,
        renamingId,
        setRenamingId,
        clipboard,
        copyShape,
        pasteShape,
        loadShapes,
        clearShapes,
      }}
    >
      {children}
    </BuildingShapesContext.Provider>
  );
}

export function useBuildingShapes() {
  const ctx = useContext(BuildingShapesContext);
  if (!ctx) throw new Error("useBuildingShapes debe usarse dentro de BuildingShapesProvider");
  return ctx;
}
