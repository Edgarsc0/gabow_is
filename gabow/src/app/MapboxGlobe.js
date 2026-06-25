"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import mapboxgl from "mapbox-gl";
import toast from "react-hot-toast";
import "mapbox-gl/dist/mapbox-gl.css";
import { addPolygonHoverLayer, getPolygonBounds, geoDistanceMeters } from "./utils/mapPolygons";
import { fetchLugar } from "./services/places";
import { useBuildingShapes, rectCoordsAround } from "./context/BuildingShapesContext";
import { SOURCE_ID as BUILDING_SHAPES_SOURCE_ID } from "./components/BuildingShapesLayer";

const ROOM_HIGHLIGHT_SOURCE = "room-highlight-source";
const ROOM_HIGHLIGHT_FILL = "room-highlight-fill";
const ROOM_HIGHLIGHT_OUTLINE = "room-highlight-outline";

const MEASURE_SOURCE = "measure-source";
const MEASURE_LINE = "measure-line";
const MEASURE_POINTS = "measure-points";
const MEASURE_LABEL = "measure-label";

mapboxgl.accessToken = process.env.NEXT_PUBLIC_MAPBOX_API_KEY;

const SECONDS_PER_REVOLUTION = 120;
const MAX_SPIN_ZOOM = 5;
const SLOW_SPIN_ZOOM = 3;
const INITIAL_CENTER = [0, 20];
const INITIAL_ZOOM = 1.5;

class BackControl {
  constructor(onBack) {
    this._onBack = onBack;
  }

  onAdd(map) {
    this._map = map;
    this._container = document.createElement("div");
    this._container.className = "mapboxgl-ctrl mapboxgl-ctrl-group";

    const button = document.createElement("button");
    button.type = "button";
    button.setAttribute("aria-label", "Regresar");
    button.title = "Regresar";
    button.innerHTML =
      '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#333" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:block;margin:auto"><path d="M19 12H5"/><path d="M11 18l-6-6 6-6"/></svg>';
    button.addEventListener("click", () => this._onBack());

    this._container.appendChild(button);
    return this._container;
  }

  onRemove() {
    this._container.parentNode?.removeChild(this._container);
    this._map = undefined;
  }
}

function createResultMarkerEl() {
  const el = document.createElement("div");
  el.className = "gabow-marker";
  el.innerHTML = `
    <div class="gabow-marker__label">¡Ahí está!</div>
    <div class="gabow-marker__pulse"></div>
    <div class="gabow-marker__pin"></div>
  `;
  return el;
}

const MapboxGlobe = forwardRef(function MapboxGlobe(
  { onMapClick, onExitEscom, onMapReady, onEscomLevelChange, buildingDrawMode, onBuildingClick, onEnterBuilding },
  ref
) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const markerRef = useRef(null);
  const userInteractingRef = useRef(false);
  const escomModeRef = useRef(false);
  const escomBuildingLayersRef = useRef(new Map());
  const escomLevelRef = useRef("global"); // "global" | "escom" | "building"
  const escomLugarRef = useRef(null);
  const currentEdificioIdRef = useRef(null);
  const highlightPulseRef = useRef(null);
  const buildingDrawModeRef = useRef(false);
  const measurePointsRef = useRef([]);
  const onBuildingClickRef = useRef(onBuildingClick);
  const onEscomLevelChangeRef = useRef(onEscomLevelChange);
  const { clearShapes } = useBuildingShapes();
  const clearShapesRef = useRef(clearShapes);
  clearShapesRef.current = clearShapes;

  useEffect(() => {
    buildingDrawModeRef.current = buildingDrawMode;
  }, [buildingDrawMode]);
  useEffect(() => {
    onBuildingClickRef.current = onBuildingClick;
  }, [onBuildingClick]);
  useEffect(() => {
    onEscomLevelChangeRef.current = onEscomLevelChange;
  }, [onEscomLevelChange]);

  function setEscomLevel(level) {
    escomLevelRef.current = level;
    onEscomLevelChangeRef.current?.(level);
  }

  // Entra al nivel "edificio": acota el mapa al polígono y notifica al padre. onDone corre tras la animación.
  function goToBuilding(edificioId, coordenadas, onDone) {
    const map = mapRef.current;
    if (!map) return;
    setEscomLevel("building");
    currentEdificioIdRef.current = edificioId;
    onEnterBuilding?.(edificioId);
    const bounds = getPolygonBounds(coordenadas);
    map.setMaxBounds(null);
    map.setMinZoom(0);
    map.fitBounds(bounds, { padding: 60, duration: 1500, bearing: map.getBearing(), pitch: 0 });
    map.once("moveend", () => {
      if (!mapRef.current) return;
      mapRef.current.setMaxBounds(bounds);
      mapRef.current.setMinZoom(mapRef.current.getZoom());
      onDone?.();
    });
  }

  function ensureRoomHighlightLayer(map) {
    if (map.getSource(ROOM_HIGHLIGHT_SOURCE)) return;
    map.addSource(ROOM_HIGHLIGHT_SOURCE, {
      type: "geojson",
      data: { type: "FeatureCollection", features: [] },
    });
    map.addLayer({
      id: ROOM_HIGHLIGHT_FILL,
      type: "fill",
      source: ROOM_HIGHLIGHT_SOURCE,
      paint: { "fill-color": "#f59e0b", "fill-opacity": 0.55 },
    });
    map.addLayer({
      id: ROOM_HIGHLIGHT_OUTLINE,
      type: "line",
      source: ROOM_HIGHLIGHT_SOURCE,
      paint: { "line-color": "#f59e0b", "line-width": 3 },
    });
  }

  function ensureMeasureLayer(map) {
    if (map.getSource(MEASURE_SOURCE)) return;
    map.addSource(MEASURE_SOURCE, {
      type: "geojson",
      data: { type: "FeatureCollection", features: [] },
    });
    map.addLayer({
      id: MEASURE_LINE,
      type: "line",
      source: MEASURE_SOURCE,
      filter: ["==", ["geometry-type"], "LineString"],
      paint: { "line-color": "#2563eb", "line-width": 3, "line-dasharray": [2, 1] },
    });
    map.addLayer({
      id: MEASURE_POINTS,
      type: "circle",
      source: MEASURE_SOURCE,
      filter: ["all", ["==", ["geometry-type"], "Point"], ["!", ["has", "label"]]],
      paint: { "circle-radius": 5, "circle-color": "#2563eb" },
    });
    map.addLayer({
      id: MEASURE_LABEL,
      type: "symbol",
      source: MEASURE_SOURCE,
      filter: ["has", "label"],
      layout: {
        "text-field": ["get", "label"],
        "text-size": 13,
        "text-anchor": "bottom",
        "text-offset": [0, -0.4],
        "symbol-placement": "point",
      },
      paint: {
        "text-color": "#1d4ed8",
        "text-halo-color": "#ffffff",
        "text-halo-width": 1.5,
      },
    });
  }

  function pulseRoomHighlight(map) {
    if (highlightPulseRef.current) clearInterval(highlightPulseRef.current);
    let toggles = 0;
    highlightPulseRef.current = setInterval(() => {
      if (!mapRef.current || !mapRef.current.getLayer(ROOM_HIGHLIGHT_FILL)) {
        clearInterval(highlightPulseRef.current);
        return;
      }
      const opacity = toggles % 2 === 0 ? 0.15 : 0.55;
      mapRef.current.setPaintProperty(ROOM_HIGHLIGHT_FILL, "fill-opacity", opacity);
      toggles += 1;
      if (toggles >= 8) {
        clearInterval(highlightPulseRef.current);
        mapRef.current.setPaintProperty(ROOM_HIGHLIGHT_FILL, "fill-opacity", 0.55);
      }
    }, 350);
  }

  useImperativeHandle(ref, () => ({
    flyTo(coords) {
      userInteractingRef.current = true;

      markerRef.current?.remove();
      markerRef.current = new mapboxgl.Marker({ element: createResultMarkerEl(), anchor: "bottom" })
        .setLngLat(coords)
        .addTo(mapRef.current);

      mapRef.current?.flyTo({ center: coords, zoom: 14, duration: 2500 });
    },
    clearMarker() {
      markerRef.current?.remove();
      markerRef.current = null;
    },
    clearMeasure() {
      measurePointsRef.current = [];
      mapRef.current?.getSource(MEASURE_SOURCE)?.setData({ type: "FeatureCollection", features: [] });
    },
    highlightRoom(room) {
      const map = mapRef.current;
      if (!map || !room) return;
      userInteractingRef.current = true;

      const doHighlight = () => {
        if (!mapRef.current) return;
        ensureRoomHighlightLayer(mapRef.current);
        const coords = rectCoordsAround(room.lng, room.lat, room.width, room.height, room.rotation);
        mapRef.current.getSource(ROOM_HIGHLIGHT_SOURCE)?.setData({
          type: "Feature",
          geometry: { type: "Polygon", coordinates: [coords] },
        });
        mapRef.current.flyTo({ center: [room.lng, room.lat], zoom: 20, duration: 1200 });
        pulseRoomHighlight(mapRef.current);
      };

      if (escomLevelRef.current === "building" && currentEdificioIdRef.current === room.edificioId) {
        doHighlight();
      } else {
        const edificio = escomLugarRef.current?.edificios?.find((e) => e.id === room.edificioId);
        if (!edificio) return;
        goToBuilding(edificio.id, edificio.coordenadas, doHighlight);
      }
    },
    async restrictToEscom() {
      userInteractingRef.current = true;
      escomModeRef.current = true;
      markerRef.current?.remove();
      const map = mapRef.current;
      if (!map) return;

      const lugar = await fetchLugar("escom");
      escomLugarRef.current = lugar;
      setEscomLevel("escom");

      map.flyTo({
        center: [lugar.centro_lng, lugar.centro_lat],
        zoom: lugar.zoom,
        pitch: 0,
        bearing: lugar.bearing,
        duration: 2500
      });

      setTimeout(() => {
        if (mapRef.current) {
          mapRef.current.setMaxBounds(lugar.perimetro);
          mapRef.current.setMinZoom(lugar.min_zoom);
          lugar.edificios.forEach((edificio) => {
            if (!escomBuildingLayersRef.current.has(edificio.id)) {
              escomBuildingLayersRef.current.set(
                edificio.id,
                addPolygonHoverLayer(mapRef.current, {
                  id: `edificio-${edificio.id}`,
                  coordinates: edificio.coordenadas,
                  color: edificio.color,
                  label: edificio.nombre,
                  onSelect: (coordenadas) => goToBuilding(edificio.id, coordenadas),
                })
              );
            }
          });
          escomBuildingLayersRef.current.forEach((layer) => layer.show());
        }
      }, 2500);
    },
    freeBounds() {
      escomModeRef.current = false;
      setEscomLevel("global");
      escomLugarRef.current = null;
      currentEdificioIdRef.current = null;
      if (highlightPulseRef.current) clearInterval(highlightPulseRef.current);
      if (!mapRef.current) return;
      mapRef.current.setMaxBounds(null);
      mapRef.current.setMinZoom(0);
      escomBuildingLayersRef.current.forEach((layer) => layer.hide());
      mapRef.current.getSource(ROOM_HIGHLIGHT_SOURCE)?.setData({ type: "FeatureCollection", features: [] });
    },

  }));

  useEffect(() => {
    if (mapRef.current) return;

    const map = new mapboxgl.Map({
      container: containerRef.current,
      style: "mapbox://styles/mapbox/standard",
      projection: "globe",
      zoom: INITIAL_ZOOM,
      center: INITIAL_CENTER,
    });
    mapRef.current = map;

    map.addControl(new mapboxgl.NavigationControl({ showCompass: false }), "bottom-right");

    const geolocate = new mapboxgl.GeolocateControl({
      positionOptions: { enableHighAccuracy: true },
      trackUserLocation: true,
      showUserHeading: true,
    });
    map.addControl(geolocate, "bottom-right");

    function spinGlobe() {
      const zoom = map.getZoom();
      if (userInteractingRef.current || zoom >= MAX_SPIN_ZOOM) return;

      let distancePerSecond = 360 / SECONDS_PER_REVOLUTION;
      if (zoom > SLOW_SPIN_ZOOM) {
        const zoomDif = (MAX_SPIN_ZOOM - zoom) / (MAX_SPIN_ZOOM - SLOW_SPIN_ZOOM);
        distancePerSecond *= zoomDif;
      }
      const center = map.getCenter();
      center.lng -= distancePerSecond;
      map.easeTo({ center, duration: 1000, easing: (n) => n });
    }

    map.on("mousedown", () => (userInteractingRef.current = true));
    map.on("dragstart", () => (userInteractingRef.current = true));
    map.on("moveend", spinGlobe);
    map.on("click", (e) => {
      if (escomLevelRef.current === "building") {
        if (buildingDrawModeRef.current) {
          onBuildingClickRef.current?.({ lat: e.lngLat.lat, lng: e.lngLat.lng });
        }
        return;
      }
      if (onMapClick && !escomModeRef.current) {
        onMapClick({ lat: e.lngLat.lat, lng: e.lngLat.lng });
      }
    });

    map.on("contextmenu", (e) => {
      e.preventDefault();
      const { lat, lng } = e.lngLat;

      const ripple = document.createElement("div");
      ripple.className = "gabow-ripple";
      ripple.style.left = `${e.point.x}px`;
      ripple.style.top = `${e.point.y}px`;
      containerRef.current?.appendChild(ripple);
      ripple.addEventListener("animationend", () => ripple.remove());

      navigator.clipboard?.writeText(`${lat}, ${lng}`);

      ensureMeasureLayer(map);
      if (measurePointsRef.current.length >= 2) measurePointsRef.current = [];
      measurePointsRef.current.push([lng, lat]);

      const points = measurePointsRef.current;
      const features = points.map((coord) => ({
        type: "Feature",
        properties: {},
        geometry: { type: "Point", coordinates: coord },
      }));

      if (points.length === 2) {
        const [[lng1, lat1], [lng2, lat2]] = points;
        const meters = geoDistanceMeters(lat1, lng1, lat2, lng2);
        const label = meters >= 1000 ? `${(meters / 1000).toFixed(2)} km` : `${meters.toFixed(1)} m`;
        const midpoint = [(lng1 + lng2) / 2, (lat1 + lat2) / 2];

        features.push({ type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: points } });
        features.push({ type: "Feature", properties: { label }, geometry: { type: "Point", coordinates: midpoint } });

        toast.success(`Distancia: ${label}`);
      } else {
        toast.success("¡Copiado en portapapeles! Clic derecho en otro punto para medir distancia.");
      }

      map.getSource(MEASURE_SOURCE)?.setData({ type: "FeatureCollection", features });
    });

    map.on("load", () => {
      spinGlobe();
      onMapReady?.(map);
    });

    map.addControl(
      new BackControl(() => {
        if (escomLevelRef.current === "building") {
          const lugar = escomLugarRef.current;
          if (!lugar) return;
          clearShapesRef.current?.();
          currentEdificioIdRef.current = null;
          if (highlightPulseRef.current) clearInterval(highlightPulseRef.current);
          map.getSource(BUILDING_SHAPES_SOURCE_ID)?.setData({ type: "FeatureCollection", features: [] });
          map.getSource(ROOM_HIGHLIGHT_SOURCE)?.setData({ type: "FeatureCollection", features: [] });
          // .hide()+.show() desbloquea el polígono rojo (addPolygonHoverLayer lo deja "locked" tras el clic).
          escomBuildingLayersRef.current.forEach((layer) => {
            layer.hide();
            layer.show();
          });
          map.setMaxBounds(null);
          map.setMinZoom(0);
          map.flyTo({
            center: [lugar.centro_lng, lugar.centro_lat],
            zoom: lugar.zoom,
            pitch: 0,
            bearing: lugar.bearing,
            duration: 1500,
          });
          map.once("moveend", () => {
            if (!mapRef.current) return;
            mapRef.current.setMaxBounds(lugar.perimetro);
            mapRef.current.setMinZoom(lugar.min_zoom);
          });
          setEscomLevel("escom");
          return;
        }

        userInteractingRef.current = false;
        escomModeRef.current = false;
        setEscomLevel("global");
        escomLugarRef.current = null;
        map.setMaxBounds(null);
        map.setMinZoom(0);
        escomBuildingLayersRef.current.forEach((layer) => layer.hide());

        map.easeTo({ center: INITIAL_CENTER, zoom: INITIAL_ZOOM, duration: 1200, pitch: 0, bearing: 0 });
        onExitEscom?.();
      }),
      "bottom-right"
    );

    return () => {
      markerRef.current?.remove();
      map.remove();
      mapRef.current = null;
    };
  }, []);

  return <div ref={containerRef} className="h-screen w-full relative" />;
});

export default MapboxGlobe;
