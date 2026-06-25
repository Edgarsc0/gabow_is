"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import { Slide } from "react-awesome-reveal";
import { Search, X } from "lucide-react";
import { geocodeQuery } from "../services/googleGeocoding";

const DEBOUNCE_MS = 250;

const SearchBar = forwardRef(function SearchBar({ onSelectLocation, onSelectPlace, restricted, rooms, onSelectRoom }, ref) {
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [isOpen, setIsOpen] = useState(false);
  const [show, setShow] = useState(false);
  const debounceRef = useRef(null);

  useImperativeHandle(ref, () => ({
    clear() {
      if (query.trim()) handleClear();
    },
  }));

  useEffect(() => {
    const timer = setTimeout(() => setShow(true), 1000);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);

    if (!query.trim()) {
      setSuggestions([]);
      setIsOpen(false);
      return;
    }

    debounceRef.current = setTimeout(async () => {
      if (restricted) {
        const q = query.trim().toLowerCase();
        const results = (rooms || [])
          .filter((r) => r.text.toLowerCase().includes(q))
          .slice(0, 20)
          .map((r) => ({
            placeId: `room-${r.pisoId}-${r.id}`,
            name: `${r.text} · ${r.edificioNombre} · ${r.pisoNombre}`,
            room: r,
          }));
        setSuggestions(results);
        setIsOpen(results.length > 0);
        return;
      }

      try {
        const results = await geocodeQuery(query);
        setSuggestions(results);
        setIsOpen(results.length > 0);
      } catch (err) {
        console.error("geocodeQuery failed:", err);
        setSuggestions([]);
        setIsOpen(false);
      }
    }, DEBOUNCE_MS);

    return () => clearTimeout(debounceRef.current);
  }, [query, restricted, rooms]);

  function handleSelect(suggestion) {
    setIsOpen(false);
    setQuery(suggestion.name);
    if (restricted) {
      onSelectRoom?.(suggestion.room);
      return;
    }
    onSelectLocation([suggestion.lng, suggestion.lat]);
    onSelectPlace?.(suggestion.placeId);
  }

  function handleClear() {
    setQuery("");
    setSuggestions([]);
    setIsOpen(false);
  }

  if (!show) return null;

  return (
    <Slide direction="down" duration={500} triggerOnce className="absolute top-4 left-1/2 -translate-x-1/2 z-10 w-full max-w-md px-4">
      <div>
        <div className="group relative">
          <Search
            className="pointer-events-none absolute left-4 top-1/2 z-10"
            width={18}
            height={18}
            strokeWidth={2.5}
            color="#000000"
            style={{ transform: "translateY(-50%)" }}
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={restricted ? "Busca un salón (ej. 1014)..." : "¿A dónde quieres ir? Busca una ciudad, dirección o lugar..."}
            className="w-full rounded-full border border-white/60 bg-white/98 px-11 py-3 text-sm text-gray-800 shadow-[0_8px_30px_rgba(0,0,0,0.14)] backdrop-blur-xl outline-none transition focus:border-blue-400/70 focus:bg-white focus:ring-4 focus:ring-blue-400/20"
          />
          {query && (
            <button
              type="button"
              onClick={handleClear}
              aria-label="Limpiar búsqueda"
              className="absolute right-3 top-1/2 z-10 -translate-y-1/2 rounded-full p-1 text-gray-500 transition hover:bg-black/10 hover:text-gray-800"
            >
              <X className="h-4 w-4" strokeWidth={2} />
            </button>
          )}
        </div>
        {isOpen && (
          <ul className="mt-2 max-h-64 overflow-y-auto rounded-2xl border border-white/60 bg-white/98 py-1 shadow-[0_8px_30px_rgba(0,0,0,0.14)] backdrop-blur-xl">
            {suggestions.map((s) => (
              <li
                key={s.placeId}
                onClick={() => handleSelect(s)}
                className="flex cursor-pointer items-center gap-3 px-4 py-2.5 transition hover:bg-blue-50/80"
              >
                <svg
                  className="h-3.5 w-3.5 flex-shrink-0 text-gray-400"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 1 1 16 0Z" />
                  <circle cx="12" cy="10" r="2.5" />
                </svg>
                <div className="truncate text-sm font-medium text-gray-900">{s.name}</div>
              </li>
            ))}
          </ul>
        )}
        <div className="mt-1.5 flex justify-end gap-1 pr-1" style={{ display: restricted ? "none" : undefined }}>
          <span
            className="select-none text-[11px] font-medium tracking-wide [mix-blend-mode:difference]"
            style={{ color: "#fff" }}
          >
            Powered by
          </span>
          <span className="select-none text-[11px] font-bold tracking-wide drop-shadow-[0_1px_1px_rgba(0,0,0,0.35)]">
            <span style={{ color: "#4285F4" }}>G</span>
            <span style={{ color: "#EA4335" }}>o</span>
            <span style={{ color: "#FBBC05" }}>o</span>
            <span style={{ color: "#4285F4" }}>g</span>
            <span style={{ color: "#34A853" }}>l</span>
            <span style={{ color: "#EA4335" }}>e</span>
          </span>
        </div>
      </div>
    </Slide>
  );
});

export default SearchBar;
