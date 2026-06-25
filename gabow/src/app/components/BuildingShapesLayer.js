"use client";

import { useEffect, useRef } from "react";

export const SOURCE_ID = "building-shapes-source";
const FILL_ID = "building-shapes-fill";
const OUTLINE_ID = "building-shapes-outline";
const LABEL_ID = "building-shapes-label";

function shapesToGeoJSON(shapes) {
  return {
    type: "FeatureCollection",
    features: shapes.map((s) => ({
      type: "Feature",
      id: s.id,
      properties: { id: s.id, text: s.text || "" },
      geometry: { type: "Polygon", coordinates: [s.coordinates] },
    })),
  };
}

// Capa mapbox que dibuja los cuadrados en memoria sobre el edificio actual.
// onSelectShape(id): clic en un cuadrado existente (selecciona, abre panel de texto).
// onMoveShape(id, lng, lat): arrastre de cuerpo (solo si mode === "move").
// mode: "add" | "move" | "resize" | "rotate" | null — controla qué interacción está activa.
export default function BuildingShapesLayer({ map, shapes, onSelectShape, onMoveShape, mode }) {
  const mountedRef = useRef(false);
  const shapesRef = useRef(shapes);
  shapesRef.current = shapes;
  const onSelectShapeRef = useRef(onSelectShape);
  onSelectShapeRef.current = onSelectShape;
  const onMoveShapeRef = useRef(onMoveShape);
  onMoveShapeRef.current = onMoveShape;
  const modeRef = useRef(mode);
  modeRef.current = mode;

  useEffect(() => {
    if (!map) return;

    function setup() {
      if (mountedRef.current || !map.isStyleLoaded()) return;

      // Residuo de un montaje anterior (ej. al reentrar al edificio tras "Regresar").
      [FILL_ID, OUTLINE_ID, LABEL_ID].forEach((id) => {
        if (map.getLayer(id)) map.removeLayer(id);
      });
      if (map.getSource(SOURCE_ID)) map.removeSource(SOURCE_ID);

      mountedRef.current = true;

      map.addSource(SOURCE_ID, { type: "geojson", data: shapesToGeoJSON(shapesRef.current) });

      map.addLayer({
        id: FILL_ID,
        type: "fill",
        source: SOURCE_ID,
        paint: { "fill-color": "#2563eb", "fill-opacity": 0.35 },
      });

      map.addLayer({
        id: OUTLINE_ID,
        type: "line",
        source: SOURCE_ID,
        paint: { "line-color": "#2563eb", "line-width": 2 },
      });

      map.addLayer({
        id: LABEL_ID,
        type: "symbol",
        source: SOURCE_ID,
        layout: {
          "text-field": ["get", "text"],
          "text-size": 12,
          "text-allow-overlap": true,
        },
        paint: { "text-color": "#111827", "text-halo-color": "#fff", "text-halo-width": 1 },
      });

      let draggingId = null;
      let dragOffset = { lng: 0, lat: 0 };

      map.on("mouseenter", FILL_ID, () => {
        if (modeRef.current === "move") map.getCanvas().style.cursor = "move";
      });
      map.on("mouseleave", FILL_ID, () => {
        if (!draggingId) map.getCanvas().style.cursor = "";
      });

      map.on("mousedown", FILL_ID, (e) => {
        if (modeRef.current === "add") return;
        const id = e.features?.[0]?.properties?.id;
        if (!id) return;
        e.preventDefault();
        onSelectShapeRef.current?.(id);
        if (modeRef.current !== "move") return;
        draggingId = id;
        const shape = shapesRef.current.find((s) => s.id === id);
        dragOffset = shape
          ? { lng: shape.lng - e.lngLat.lng, lat: shape.lat - e.lngLat.lat }
          : { lng: 0, lat: 0 };
        map.dragPan.disable();
      });

      function onWindowMouseMove(e) {
        if (!draggingId) return;
        const rect = map.getContainer().getBoundingClientRect();
        const lngLat = map.unproject([e.clientX - rect.left, e.clientY - rect.top]);
        onMoveShapeRef.current?.(draggingId, lngLat.lng + dragOffset.lng, lngLat.lat + dragOffset.lat);
      }

      function onWindowMouseUp() {
        if (!draggingId) return;
        draggingId = null;
        map.dragPan.enable();
        map.getCanvas().style.cursor = "";
      }

      window.addEventListener("mousemove", onWindowMouseMove);
      window.addEventListener("mouseup", onWindowMouseUp);

      map.on("click", FILL_ID, (e) => {
        if (modeRef.current === "add") return;
        const id = e.features?.[0]?.properties?.id;
        if (id) onSelectShapeRef.current?.(id);
      });
    }

    setup();
    map.on("load", setup);
    return () => map.off("load", setup);
  }, [map]);

  useEffect(() => {
    if (!map || !mountedRef.current) return;
    const source = map.getSource(SOURCE_ID);
    source?.setData(shapesToGeoJSON(shapes));
  }, [map, shapes]);

  return null;
}
