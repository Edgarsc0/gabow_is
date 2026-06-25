"use client";

import { useEffect, useRef, useState } from "react";
import { useSession } from "next-auth/react";
import { Fade } from "react-awesome-reveal";
import MapboxGlobe from "./MapboxGlobe";
import SearchBar from "./components/SearchBar";
import Logo from "./components/Logo";
import PlaceSidebar from "./components/PlaceSidebar";
import LoginButton from "./components/LoginButton";
import BuildingShapeEditor from "./components/BuildingShapeEditor";
import PisoManager from "./components/PisoManager";
import { BuildingShapesProvider, useBuildingShapes } from "./context/BuildingShapesContext";
import { fetchPlaceFromCoords } from "./services/googlePlaces";
import { fetchAllPisos, fetchLugar } from "./services/places";

export default function Home() {
  return (
    <BuildingShapesProvider>
      <HomeContent />
    </BuildingShapesProvider>
  );
}

function HomeContent() {
  const globeRef = useRef(null);
  const searchBarRef = useRef(null);
  const { data: session } = useSession();
  const [selectedPlaceId, setSelectedPlaceId] = useState(null);
  const [escomMode, setEscomMode] = useState(false);
  const [mapInstance, setMapInstance] = useState(null);
  const [escomLevel, setEscomLevel] = useState("global");
  const [edificioId, setEdificioId] = useState(null);
  const [rooms, setRooms] = useState([]);
  const { mode, addShape, pasteShape } = useBuildingShapes();

  useEffect(() => {
    if (!escomMode || rooms.length > 0) return;
    Promise.all([fetchLugar("escom"), fetchAllPisos()])
      .then(([lugar, pisos]) => {
        const edificioNombres = new Map(lugar.edificios.map((e) => [e.id, e.nombre]));
        const flat = pisos.flatMap((piso) =>
          piso.cuadros.map((c) => ({
            id: c.id,
            text: c.text,
            lat: c.lat,
            lng: c.lng,
            width: c.width,
            height: c.height,
            rotation: c.rotation,
            pisoId: piso.id,
            pisoNombre: piso.nombre,
            edificioId: piso.edificio,
            edificioNombre: edificioNombres.get(piso.edificio) || `Edificio ${piso.edificio}`,
          }))
        );
        setRooms(flat);
      })
      .catch((err) => console.error("Error al cargar salones:", err));
  }, [escomMode, rooms.length]);

  const handleMapClick = async ({ lat, lng }) => {
    try {
      const placeId = await fetchPlaceFromCoords(lat, lng);
      setSelectedPlaceId(placeId);
      globeRef.current?.flyTo([lng, lat]);
    } catch (err) {
      console.error("Error al obtener el lugar desde las coordenadas:", err);
    }
  };



  return (
    <>
      <Logo />
      <button
        type="button"
        onClick={() => globeRef.current?.clearMeasure()}
        className="absolute top-24 left-4 z-10 rounded-2xl border border-white/60 bg-white/95 px-4 py-2 text-sm font-semibold text-gray-800 shadow-[0_8px_30px_rgba(0,0,0,0.14)] backdrop-blur-xl"
      >
        Limpiar medición
      </button>
      <LoginButton />
      <SearchBar
        ref={searchBarRef}
        onSelectLocation={(coords) => globeRef.current?.flyTo(coords)}
        onSelectPlace={setSelectedPlaceId}
        restricted={escomMode}
        rooms={rooms}
        onSelectRoom={(room) => globeRef.current?.highlightRoom(room)}
      />
      <PlaceSidebar
        placeId={selectedPlaceId}
        onEnterEscom={() => {
          globeRef.current?.restrictToEscom();
          setEscomMode(true);
          setSelectedPlaceId(null);
          globeRef.current?.clearMarker();
          searchBarRef.current?.clear();
        }}
        onClose={() => {
          setSelectedPlaceId(null);
          setEscomMode(false);
          globeRef.current?.clearMarker();
          globeRef.current?.freeBounds();
        }}
      />

      <Fade>
        <MapboxGlobe
          ref={globeRef}
          onMapClick={handleMapClick}
          onExitEscom={() => {
            setEscomMode(false);
          }}
          onMapReady={setMapInstance}
          onEscomLevelChange={(level) => {
            setEscomLevel(level);
            if (level !== "building") setEdificioId(null);
          }}
          onEnterBuilding={setEdificioId}
          buildingDrawMode={mode === "add" || mode === "paste"}
          onBuildingClick={({ lat, lng }) => (mode === "paste" ? pasteShape(lng, lat) : addShape(lng, lat))}
        />
      </Fade>

      <PisoManager active={escomMode && escomLevel === "building"} edificioId={edificioId} />
      <BuildingShapeEditor map={mapInstance} active={escomMode && escomLevel === "building"} />
    </>
  );
}
