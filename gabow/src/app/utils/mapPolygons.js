// r_t: radio medio de la Tierra (modelo esférico), tomado de proyecto_cg/presentation.tex.
const EARTH_RADIUS_M = 6371009;

// Vector de posición geocéntrico V(alpha, beta), sección "Vector de Posición Geocéntrico".
function geocentricVector(latDeg, lngDeg) {
  const alpha = (latDeg * Math.PI) / 180;
  const beta = (lngDeg * Math.PI) / 180;
  const cosAlpha = Math.cos(alpha);
  return [
    EARTH_RADIUS_M * cosAlpha * Math.cos(beta),
    EARTH_RADIUS_M * cosAlpha * Math.sin(beta),
    EARTH_RADIUS_M * Math.sin(alpha),
  ];
}

// Distancia real sobre la superficie terrestre entre dos puntos (lat/lng en grados),
// vía producto punto: l = r_t * arccos((V1 . V2) / r_t^2). Sección "Cálculo de Distancias".
export function geoDistanceMeters(lat1, lng1, lat2, lng2) {
  const [x1, y1, z1] = geocentricVector(lat1, lng1);
  const [x2, y2, z2] = geocentricVector(lat2, lng2);
  const dot = x1 * x2 + y1 * y2 + z1 * z2;
  const cosTheta = Math.min(1, Math.max(-1, dot / (EARTH_RADIUS_M * EARTH_RADIUS_M)));
  return EARTH_RADIUS_M * Math.acos(cosTheta);
}

// Calcula el bounding box [[swLng, swLat], [neLng, neLat]] de un anillo de coordenadas.
export function getPolygonBounds(coordinates) {
  let minLng = Infinity, minLat = Infinity, maxLng = -Infinity, maxLat = -Infinity;
  coordinates.forEach(([lng, lat]) => {
    if (lng < minLng) minLng = lng;
    if (lng > maxLng) maxLng = lng;
    if (lat < minLat) minLat = lat;
    if (lat > maxLat) maxLat = lat;
  });
  return [[minLng, minLat], [maxLng, maxLat]];
}

// Centroide simple (promedio de vértices) de un anillo de coordenadas [[lng, lat], ...].
function getPolygonCentroid(coordinates) {
  const n = coordinates.length;
  const sum = coordinates.reduce((acc, [lng, lat]) => [acc[0] + lng, acc[1] + lat], [0, 0]);
  return [sum[0] / n, sum[1] / n];
}

// Crea source + capas fill/outline/label para un polígono con efecto hover (resalta solo con mouse encima).
// coordinates: array de [lng, lat] formando anillo cerrado.
// label: texto a mostrar centrado sobre el polígono (ej. nombre del edificio).
// onSelect: callback(coordinates) ejecutado al hacer clic; tras el clic se desactiva el hover.
// Devuelve { show, hide } para alternar visibilidad (ej. al entrar/salir de una vista acotada).
export function addPolygonHoverLayer(map, { id, coordinates, color = "#dc2626", label, onSelect }) {
  const sourceId = `${id}-source`;
  const fillId = `${id}-fill`;
  const outlineId = `${id}-outline`;
  const labelSourceId = `${id}-label-source`;
  const labelId = `${id}-label`;
  let hoverFeatureId = null;
  let locked = false;

  map.addSource(sourceId, {
    type: "geojson",
    generateId: true,
    data: {
      type: "Feature",
      geometry: { type: "Polygon", coordinates: [coordinates] },
    },
  });

  map.addLayer({
    id: fillId,
    type: "fill",
    source: sourceId,
    layout: { visibility: "none" },
    paint: {
      "fill-color": color,
      "fill-opacity": ["case", ["boolean", ["feature-state", "hover"], false], 0.45, 0],
    },
  });

  map.addLayer({
    id: outlineId,
    type: "line",
    source: sourceId,
    layout: { visibility: "none" },
    paint: {
      "line-color": color,
      "line-width": 2,
      "line-opacity": ["case", ["boolean", ["feature-state", "hover"], false], 1, 0],
    },
  });

  if (label) {
    map.addSource(labelSourceId, {
      type: "geojson",
      data: {
        type: "Feature",
        geometry: { type: "Point", coordinates: getPolygonCentroid(coordinates) },
        properties: { label },
      },
    });

    map.addLayer({
      id: labelId,
      type: "symbol",
      source: labelSourceId,
      layout: {
        visibility: "none",
        "text-field": ["get", "label"],
        "text-size": 13,
        "text-allow-overlap": true,
      },
      paint: {
        "text-color": "#1f2937",
        "text-halo-color": "#ffffff",
        "text-halo-width": 1.5,
      },
    });
  }

  map.on("mousemove", fillId, (e) => {
    if (locked) return;
    map.getCanvas().style.cursor = "pointer";
    if (!e.features?.length) return;
    const featureId = e.features[0].id;
    if (hoverFeatureId === featureId) return;
    if (hoverFeatureId !== null) {
      map.setFeatureState({ source: sourceId, id: hoverFeatureId }, { hover: false });
    }
    hoverFeatureId = featureId;
    map.setFeatureState({ source: sourceId, id: featureId }, { hover: true });
  });

  map.on("mouseleave", fillId, () => {
    if (locked) return;
    map.getCanvas().style.cursor = "";
    if (hoverFeatureId !== null) {
      map.setFeatureState({ source: sourceId, id: hoverFeatureId }, { hover: false });
    }
    hoverFeatureId = null;
  });

  map.on("click", fillId, () => {
    if (locked) return;
    locked = true;
    map.getCanvas().style.cursor = "";
    if (hoverFeatureId !== null) {
      map.setFeatureState({ source: sourceId, id: hoverFeatureId }, { hover: false });
      hoverFeatureId = null;
    }
    onSelect?.(coordinates);
  });

  return {
    show() {
      map.setLayoutProperty(fillId, "visibility", "visible");
      map.setLayoutProperty(outlineId, "visibility", "visible");
      if (label) map.setLayoutProperty(labelId, "visibility", "visible");
    },
    hide() {
      map.setLayoutProperty(fillId, "visibility", "none");
      map.setLayoutProperty(outlineId, "visibility", "none");
      if (label) map.setLayoutProperty(labelId, "visibility", "none");
      map.getCanvas().style.cursor = "";
      locked = false;
      if (hoverFeatureId !== null) {
        map.setFeatureState({ source: sourceId, id: hoverFeatureId }, { hover: false });
        hoverFeatureId = null;
      }
    },
  };
}
