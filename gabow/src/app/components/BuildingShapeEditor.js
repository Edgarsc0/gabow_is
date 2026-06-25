"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useBuildingShapes, getEdgeHandleLngLat, getRotateHandleLngLat } from "../context/BuildingShapesContext";
import BuildingShapesLayer from "./BuildingShapesLayer";

const EDGES = ["east", "west", "north", "south"];
const EDGE_CURSOR = { east: "ew-resize", west: "ew-resize", north: "ns-resize", south: "ns-resize" };

const MODE_BUTTONS = [
  { mode: "add", label: "Agregar cuadrado" },
  { mode: "move", label: "Mover" },
  { mode: "resize", label: "Redimensionar" },
  { mode: "rotate", label: "Rotar" },
  { mode: "paste", label: "Pegar", needsClipboard: true },
];

// Editor de cuadrados con texto sobre la vista de edificio. Todo en memoria (sin BD).
// Controles independientes: Agregar (clic en mapa crea uno), Mover (arrastra cuerpo),
// Redimensionar (arrastra esquinas, solo cambia tamaño), Rotar (arrastra manejador, solo cambia ángulo).
export default function BuildingShapeEditor({ map, active }) {
  const {
    shapes,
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
    selectShape,
    renamingId,
    setRenamingId,
    clipboard,
    copyShape,
  } = useBuildingShapes();
  const [inputPos, setInputPos] = useState(null);
  const [handlePositions, setHandlePositions] = useState(null);
  const [edgeHandlePositions, setEdgeHandlePositions] = useState(null);
  const [rotateHandlePos, setRotateHandlePos] = useState(null);
  const draggingHandleRef = useRef(null);
  const draggingEdgeRef = useRef(null);
  const draggingRotateRef = useRef(false);

  const editingShape = shapes.find((s) => s.id === editingId) || null;

  const projectAll = useCallback(() => {
    if (!map || !editingShape) {
      setInputPos(null);
      setHandlePositions(null);
      setRotateHandlePos(null);
      return;
    }
    const center = map.project([editingShape.lng, editingShape.lat]);
    setInputPos({ x: center.x, y: center.y });

    if (mode === "resize") {
      setHandlePositions(editingShape.coordinates.slice(0, 4).map((c) => map.project(c)));
      setEdgeHandlePositions(
        EDGES.reduce((acc, edge) => {
          acc[edge] = map.project(getEdgeHandleLngLat(editingShape, edge));
          return acc;
        }, {})
      );
    } else {
      setHandlePositions(null);
      setEdgeHandlePositions(null);
    }

    if (mode === "rotate") {
      const p = map.project(getRotateHandleLngLat(editingShape));
      setRotateHandlePos({ x: p.x, y: p.y });
    } else {
      setRotateHandlePos(null);
    }
  }, [map, editingShape, mode]);

  useEffect(() => {
    if (!map) return;
    projectAll();
    map.on("move", projectAll);
    map.on("zoom", projectAll);
    return () => {
      map.off("move", projectAll);
      map.off("zoom", projectAll);
    };
  }, [map, projectAll]);

  // Arrastre de esquina (resize) y manejador de rotación: clientX/Y -> lngLat del mapa.
  useEffect(() => {
    if (!map) return;

    function onMouseMove(e) {
      if (!editingShape) return;
      const rect = map.getContainer().getBoundingClientRect();
      const point = [e.clientX - rect.left, e.clientY - rect.top];
      const lngLat = map.unproject(point);

      if (draggingHandleRef.current !== null) {
        resizeShapeFromCorner(editingShape.id, draggingHandleRef.current, lngLat.lng, lngLat.lat);
      } else if (draggingEdgeRef.current === "east" || draggingEdgeRef.current === "west") {
        resizeShapeWidth(editingShape.id, lngLat.lng, lngLat.lat);
      } else if (draggingEdgeRef.current === "north" || draggingEdgeRef.current === "south") {
        resizeShapeHeight(editingShape.id, lngLat.lng, lngLat.lat);
      } else if (draggingRotateRef.current) {
        rotateShapeFromHandle(editingShape.id, lngLat.lng, lngLat.lat);
      }
    }

    function onMouseUp() {
      if (draggingHandleRef.current === null && draggingEdgeRef.current === null && !draggingRotateRef.current) return;
      draggingHandleRef.current = null;
      draggingEdgeRef.current = null;
      draggingRotateRef.current = false;
      map.dragPan.enable();
    }

    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onMouseUp);
    return () => {
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", onMouseUp);
    };
  }, [map, editingShape, resizeShapeFromCorner, resizeShapeWidth, resizeShapeHeight, rotateShapeFromHandle]);

  if (!active) return null;

  return (
    <>
      <BuildingShapesLayer map={map} shapes={shapes} onSelectShape={selectShape} onMoveShape={moveShape} mode={mode} />

      <div className="absolute top-20 left-4 z-20 flex gap-2">
        {MODE_BUTTONS.map(({ mode: m, label, needsClipboard }) => (
          <button
            key={m}
            type="button"
            onClick={() => setMode(m)}
            disabled={(m !== "add" && m !== "paste" && !editingShape) || (needsClipboard && !clipboard)}
            className={`rounded-md px-3 py-2 text-sm font-medium shadow disabled:opacity-40 ${
              mode === m ? "bg-blue-600 text-white" : "bg-white text-gray-800"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {editingShape && inputPos && mode !== "move" && (
        <div
          className="absolute z-30 -translate-x-1/2 -translate-y-1/2"
          style={{ left: inputPos.x, top: inputPos.y }}
        >
          {renamingId === editingShape.id ? (
            <div
              className="flex items-center gap-1 rounded-md bg-white p-1 shadow-lg"
              onMouseDown={(e) => e.stopPropagation()}
            >
              <input
                autoFocus
                type="text"
                value={editingShape.text}
                onChange={(e) => setShapeText(editingShape.id, e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") setRenamingId(null);
                  if (e.key === "Escape") setRenamingId(null);
                }}
                placeholder="Texto..."
                className="w-32 rounded border border-gray-300 px-2 py-1 text-sm text-gray-900"
              />
              <button
                type="button"
                onClick={() => setRenamingId(null)}
                title="Listo"
                className="rounded px-1.5 py-1 text-sm text-gray-700 hover:bg-gray-100"
              >
                ✓
              </button>
            </div>
          ) : (
            <div
              className="flex items-center gap-1 rounded-md bg-white p-1 shadow-lg"
              onMouseDown={(e) => e.stopPropagation()}
            >
              {editingShape.text && <span className="px-1 text-sm text-gray-800">{editingShape.text}</span>}
              <button
                type="button"
                onClick={() => setRenamingId(editingShape.id)}
                title="Cambiar nombre"
                className="rounded px-2 py-1 text-sm font-medium text-gray-700 hover:bg-gray-100"
              >
                Cambiar nombre
              </button>
              <button
                type="button"
                onClick={() => copyShape(editingShape.id)}
                title="Copiar"
                className="rounded px-1.5 py-1 text-sm text-gray-700 hover:bg-gray-100"
              >
                ⧉
              </button>
              <button
                type="button"
                onClick={() => removeShape(editingShape.id)}
                title="Eliminar cuadrado"
                className="rounded px-1.5 py-1 text-sm text-red-600 hover:bg-red-50"
              >
                ✕
              </button>
            </div>
          )}
        </div>
      )}

      {editingShape &&
        handlePositions?.map((p, i) => (
          <div
            key={i}
            onMouseDown={(e) => {
              e.preventDefault();
              e.stopPropagation();
              draggingHandleRef.current = i;
              map.dragPan.disable();
            }}
            className="absolute z-30 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-sm border-2 border-white bg-blue-600 shadow"
            style={{ left: p.x, top: p.y, cursor: i % 2 === 0 ? "nwse-resize" : "nesw-resize" }}
          />
        ))}

      {editingShape &&
        edgeHandlePositions &&
        EDGES.map((edge) => (
          <div
            key={edge}
            onMouseDown={(e) => {
              e.preventDefault();
              e.stopPropagation();
              draggingEdgeRef.current = edge;
              map.dragPan.disable();
            }}
            title={edge === "east" || edge === "west" ? "Cambiar ancho" : "Cambiar alto"}
            className="absolute z-30 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-amber-500 shadow"
            style={{
              left: edgeHandlePositions[edge].x,
              top: edgeHandlePositions[edge].y,
              cursor: EDGE_CURSOR[edge],
            }}
          />
        ))}

      {editingShape && rotateHandlePos && (
        <div
          onMouseDown={(e) => {
            e.preventDefault();
            e.stopPropagation();
            draggingRotateRef.current = true;
            map.dragPan.disable();
          }}
          className="absolute z-30 h-4 w-4 -translate-x-1/2 -translate-y-1/2 cursor-grab rounded-full border-2 border-white bg-emerald-600 shadow"
          style={{ left: rotateHandlePos.x, top: rotateHandlePos.y }}
        />
      )}
    </>
  );
}
