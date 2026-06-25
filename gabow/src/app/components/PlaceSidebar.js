"use client";

import { useEffect, useState } from "react";
import { Slide } from "react-awesome-reveal";
import Image from "next/image";
import { X, Phone, Globe, Clock, Quote, Navigation, ChevronLeft, ChevronRight, Star, ShoppingBag, Truck, UtensilsCrossed } from "lucide-react";
import { fetchPlaceDetails } from "../services/googlePlaces";

const PRICE_TIERS = [
  "PRICE_LEVEL_FREE",
  "PRICE_LEVEL_INEXPENSIVE",
  "PRICE_LEVEL_MODERATE",
  "PRICE_LEVEL_EXPENSIVE",
  "PRICE_LEVEL_VERY_EXPENSIVE",
];

function PriceLevel({ level }) {
  const idx = PRICE_TIERS.indexOf(level);
  if (idx < 1) return null;

  return (
    <span className="inline-flex items-center gap-[2px] font-mono text-[11px] tracking-wide">
      {PRICE_TIERS.slice(1).map((t, i) => (
        <span key={t} className={i < idx ? "text-[#dc2626]" : "text-zinc-200"}>
          $
        </span>
      ))}
    </span>
  );
}

function RatingSeal({ rating }) {
  if (rating === null) return null;

  return (
    <div className="flex h-16 w-16 flex-shrink-0 flex-col items-center justify-center rounded-2xl bg-[#dc2626] shadow-[0_8px_20px_rgba(220,38,38,0.35)]">
      <span className="font-serif text-xl font-semibold leading-none text-white">{rating}</span>
      <span className="mt-0.5 text-[8px] font-medium uppercase tracking-[0.14em] text-white/80">rating</span>
    </div>
  );
}

export default function PlaceSidebar({ placeId, onClose, onEnterEscom }) {
  const [place, setPlace] = useState(null);
  const [loading, setLoading] = useState(false);
  const [activePhoto, setActivePhoto] = useState(0);

  useEffect(() => {
    if (!placeId) return;

    setLoading(true);
    setActivePhoto(0);
    fetchPlaceDetails(placeId)
      .then(setPlace)
      .catch((err) => {
        console.error("fetchPlaceDetails failed:", err);
        setPlace(null);
      })
      .finally(() => setLoading(false));
  }, [placeId]);

  const photoCount = place?.photos?.length ?? 0;

  useEffect(() => {
    if (photoCount < 2) return;

    const id = setInterval(() => {
      setActivePhoto((i) => (i + 1) % photoCount);
    }, 4000);

    return () => clearInterval(id);
  }, [photoCount]);

  if (!placeId) return null;

  const goToPhoto = (delta) => {
    setActivePhoto((i) => (i + delta + photoCount) % photoCount);
  };

  const isOpen = place?.openNow === true;
  const isClosedNow = place?.openNow === false;
  const isPermanentlyClosed = place?.businessStatus && place.businessStatus !== "OPERATIONAL";
  const directionsHref = place
    ? `https://www.google.com/maps/place/?q=place_id:${place.placeId}`
    : null;
    
  const isEscom = place?.name?.toLowerCase().includes("escom") || place?.name?.toLowerCase().includes("escuela superior de cómputo");

  return (
    <Slide direction="left" duration={500} triggerOnce={false} className="absolute top-0 left-0 z-20 h-full w-full max-w-md">
      <div className="relative h-full overflow-y-auto bg-white shadow-[0_8px_30px_rgba(0,0,0,0.18)]">
        <div className="absolute left-3 top-3 z-20 rounded-xl bg-white/95 px-2.5 py-1.5 shadow-md backdrop-blur-sm">
          <Image src="/gabow_ligth.png" alt="Gabow" width={84} height={28} className="h-5 w-auto" priority />
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar"
          className="absolute right-3 top-3 z-20 rounded-full bg-black/55 p-1.5 text-white/90 backdrop-blur-sm transition hover:bg-black/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#dc2626]"
        >
          <X className="h-4 w-4" strokeWidth={2} />
        </button>

        {loading && (
          <div className="flex h-full w-full flex-col animate-pulse bg-white">
            {/* Header Image Skeleton */}
            <div className="h-56 w-full bg-zinc-200/60" />
            
            <div className="px-6 pb-6 pt-9">
              {/* Title and Rating Seal Skeleton */}
              <div className="relative">
                <div className="absolute -top-16 right-0 h-16 w-16 rounded-2xl bg-zinc-200/80 shadow-sm" />
                <div className="h-7 w-3/4 rounded-md bg-zinc-200/80" />
                <div className="mt-4 h-[3px] w-12 rounded-full bg-zinc-200" />
              </div>

              {/* Address Skeleton */}
              <div className="mt-6 space-y-2.5">
                <div className="h-3.5 w-full rounded bg-zinc-100" />
                <div className="h-3.5 w-4/5 rounded bg-zinc-100" />
              </div>

              {/* Badges / Ratings Skeleton */}
              <div className="mt-5 flex gap-2.5">
                <div className="h-6 w-24 rounded-full bg-zinc-100" />
                <div className="h-6 w-16 rounded-full bg-zinc-100" />
              </div>

              {/* Status / Tags Skeleton */}
              <div className="mt-5 flex items-center gap-2">
                <div className="h-2 w-2 rounded-full bg-zinc-200" />
                <div className="h-3 w-20 rounded bg-zinc-100" />
              </div>

              <div className="mt-4 flex gap-2 border-t border-zinc-50 pt-4">
                <div className="h-6 w-24 rounded-full bg-zinc-100" />
                <div className="h-6 w-28 rounded-full bg-zinc-100" />
              </div>

              {/* Action Button Skeleton */}
              <div className="mt-6 h-[44px] w-full rounded-xl bg-zinc-200/60" />

              {/* Info Rows Skeleton */}
              <div className="mt-6 space-y-4 border-t border-zinc-50 pt-5">
                <div className="flex gap-3">
                  <div className="h-4 w-4 rounded-full bg-zinc-200" />
                  <div className="h-4 w-32 rounded bg-zinc-100" />
                </div>
                <div className="flex gap-3">
                  <div className="h-4 w-4 rounded-full bg-zinc-200" />
                  <div className="h-4 w-48 rounded bg-zinc-100" />
                </div>
                <div className="mt-6 space-y-3">
                  <div className="h-4 w-1/4 rounded bg-zinc-200" />
                  <div className="flex justify-between">
                    <div className="h-3 w-16 rounded bg-zinc-100" />
                    <div className="h-3 w-24 rounded bg-zinc-100" />
                  </div>
                  <div className="flex justify-between">
                    <div className="h-3 w-16 rounded bg-zinc-100" />
                    <div className="h-3 w-24 rounded bg-zinc-100" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {!loading && place && (
          <div>
            <div className="relative h-56 w-full overflow-hidden bg-zinc-100">
              {place.photos.length > 0 ? (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={place.photos[activePhoto]} alt={place.name} className="h-full w-full object-cover" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/0 to-transparent" />
                  {place.photos.length > 1 && (
                    <>
                      <button
                        type="button"
                        aria-label="Foto anterior"
                        onClick={() => goToPhoto(-1)}
                        className="absolute left-2 top-1/2 z-10 -translate-y-1/2 rounded-full bg-black/45 p-1.5 text-white transition hover:bg-black/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#dc2626]"
                      >
                        <ChevronLeft className="h-4 w-4" strokeWidth={2.5} />
                      </button>
                      <button
                        type="button"
                        aria-label="Foto siguiente"
                        onClick={() => goToPhoto(1)}
                        className="absolute right-2 top-1/2 z-10 -translate-y-1/2 rounded-full bg-black/45 p-1.5 text-white transition hover:bg-black/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#dc2626]"
                      >
                        <ChevronRight className="h-4 w-4" strokeWidth={2.5} />
                      </button>
                      <div className="absolute bottom-3 right-3 flex gap-1.5">
                        {place.photos.slice(0, 8).map((_, i) => (
                          <button
                            key={i}
                            type="button"
                            aria-label={`Foto ${i + 1}`}
                            onClick={() => setActivePhoto(i)}
                            className={`h-1.5 w-1.5 rounded-full transition ${
                              i === activePhoto ? "bg-[#dc2626]" : "bg-white/50 hover:bg-white/80"
                            }`}
                          />
                        ))}
                      </div>
                    </>
                  )}
                </>
              ) : (
                <div className="flex h-full items-center justify-center font-serif italic text-zinc-400">
                  Sin fotografías
                </div>
              )}
            </div>

            <div className="relative px-6 pb-6 pt-9">
              {place.rating !== null && (
                <div className="absolute -top-8 right-6">
                  <RatingSeal rating={place.rating} />
                </div>
              )}

              <h2 className="font-serif text-[26px] font-semibold leading-tight text-zinc-900 pr-16">
                {place.name}
              </h2>
              <div className="mt-2 h-[3px] w-12 rounded-full bg-[#dc2626]" />

              <p className="mt-3 text-sm leading-relaxed text-zinc-500">{place.address}</p>

              <div className="mt-3 flex flex-wrap items-center gap-2.5">
                {place.userRatingCount !== null && place.rating !== null && (
                  <span className="font-mono text-[11px] text-zinc-400">({place.userRatingCount} reseñas)</span>
                )}
                <PriceLevel level={place.priceLevel} />
              </div>

              {(isPermanentlyClosed || isOpen || isClosedNow) && (
                <div className="mt-3 flex items-center gap-2">
                  <span
                    className={`relative flex h-2 w-2 rounded-full ${
                      isPermanentlyClosed ? "bg-zinc-400" : isOpen ? "bg-[#16a34a]" : "bg-[#dc2626]"
                    }`}
                  >
                    {isOpen && <span className="absolute inset-0 animate-ping rounded-full bg-[#16a34a]/60" />}
                  </span>
                  <span className="font-mono text-xs uppercase tracking-[0.1em] text-zinc-600">
                    {isPermanentlyClosed ? "Cerrado permanentemente" : isOpen ? "Abierto" : "Cerrado ahora"}
                  </span>
                </div>
              )}

              {(place.takeout || place.delivery || place.dineIn) && (
                <div className="mt-4 flex flex-wrap gap-2 border-t border-zinc-100 pt-3">
                  {place.dineIn && (
                    <span className="flex items-center gap-1.5 rounded-full bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-700">
                      <UtensilsCrossed className="h-3.5 w-3.5" />
                      Consumo en lugar
                    </span>
                  )}
                  {place.takeout && (
                    <span className="flex items-center gap-1.5 rounded-full bg-orange-50 px-2.5 py-1 text-xs font-medium text-orange-700">
                      <ShoppingBag className="h-3.5 w-3.5" />
                      Para llevar
                    </span>
                  )}
                  {place.delivery && (
                    <span className="flex items-center gap-1.5 rounded-full bg-green-50 px-2.5 py-1 text-xs font-medium text-green-700">
                      <Truck className="h-3.5 w-3.5" />
                      A domicilio
                    </span>
                  )}
                </div>
              )}

              {directionsHref && (
                <a
                  href={isEscom ? "#" : directionsHref}
                  target={isEscom ? "_self" : "_blank"}
                  rel={isEscom ? "" : "noopener noreferrer"}
                  onClick={(e) => {
                    if (isEscom) {
                      e.preventDefault();
                      onEnterEscom?.();
                    }
                  }}
                  className="group relative mt-5 flex items-center justify-center gap-2 overflow-hidden rounded-xl bg-[#dc2626] px-4 py-3 text-sm font-bold text-white shadow-[0_6px_16px_rgba(220,38,38,0.4)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_12px_24px_rgba(220,38,38,0.6)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#dc2626]"
                >
                  <span className="absolute top-0 left-0 h-full w-full bg-gradient-to-r from-transparent via-white/30 to-transparent -translate-x-full transition-transform duration-700 ease-out group-hover:translate-x-full" />
                  <Navigation className="relative z-10 h-4 w-4 transition-transform duration-300 group-hover:scale-125 group-hover:-rotate-12" strokeWidth={2.5} />
                  <span className="relative z-10 uppercase tracking-wide">Ver interior</span>
                </a>
              )}

              {place.types.length > 0 && (
                <div className="mt-5 flex flex-wrap gap-1.5">
                  {place.types.slice(0, 6).map((type) => (
                    <span
                      key={type}
                      className="rounded-full border border-zinc-200 bg-zinc-50 px-2.5 py-1 text-[11px] font-medium capitalize text-zinc-600"
                    >
                      {type.replaceAll("_", " ")}
                    </span>
                  ))}
                </div>
              )}

              {place.summary && (
                <div className="mt-5 flex gap-2 border-l-2 border-[#dc2626] pl-3">
                  <Quote className="h-3.5 w-3.5 flex-shrink-0 translate-y-0.5 text-[#dc2626]" strokeWidth={2.5} />
                  <p className="font-serif text-[15px] italic leading-snug text-zinc-700">{place.summary}</p>
                </div>
              )}

              {(place.phone || place.website) && (
                <div className="mt-5 space-y-2 border-t border-zinc-100 pt-4">
                  {place.phone && (
                    <a
                      href={`tel:${place.phone}`}
                      className="flex items-center gap-2.5 text-sm text-zinc-700 transition hover:text-[#dc2626]"
                    >
                      <Phone className="h-4 w-4 flex-shrink-0 text-zinc-400" />
                      <span className="font-mono">{place.phone}</span>
                    </a>
                  )}

                  {place.website && (
                    <a
                      href={place.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2.5 text-sm text-zinc-700 transition hover:text-[#dc2626]"
                    >
                      <Globe className="h-4 w-4 flex-shrink-0 text-zinc-400" />
                      <span className="truncate">{place.website.replace(/^https?:\/\//, "")}</span>
                    </a>
                  )}
                </div>
              )}

              {place.openingHours.length > 0 && (
                <div className="mt-5 border-t border-zinc-100 pt-4">
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-zinc-500">
                    <Clock className="h-3.5 w-3.5 text-zinc-400" />
                    <span>Horario</span>
                  </div>
                  <ul className="mt-2 space-y-1">
                    {place.openingHours.map((line) => {
                      const [day, ...rest] = line.split(": ");
                      return (
                        <li key={line} className="flex justify-between gap-3 text-[13px] text-zinc-700">
                          <span className="text-zinc-500">{day}</span>
                          <span className="font-mono text-[12px]">{rest.join(": ")}</span>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}

              {place.reviews && place.reviews.length > 0 && (
                <div className="mt-5 border-t border-zinc-100 pt-5">
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-zinc-500 mb-4">
                    <Star className="h-3.5 w-3.5 text-zinc-400" />
                    <span>Reseñas destacadas</span>
                  </div>
                  <div className="space-y-4">
                    {place.reviews.slice(0, 5).map((review, idx) => (
                      <div key={idx} className="rounded-xl border border-zinc-100 bg-zinc-50/50 p-4 shadow-sm">
                        <div className="flex items-start gap-3">
                          {review.authorAttribution?.photoUri ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={review.authorAttribution.photoUri}
                              alt={review.authorAttribution.displayName}
                              className="h-8 w-8 rounded-full object-cover"
                            />
                          ) : (
                            <div className="h-8 w-8 rounded-full bg-zinc-200" />
                          )}
                          <div className="flex-1 overflow-hidden">
                            <h4 className="truncate text-[13px] font-semibold text-zinc-800">
                              {review.authorAttribution?.displayName || "Usuario de Google"}
                            </h4>
                            <div className="mt-0.5 flex items-center justify-between">
                              <div className="flex items-center gap-0.5">
                                {Array.from({ length: 5 }).map((_, i) => (
                                  <Star
                                    key={i}
                                    className={`h-3 w-3 ${
                                      i < review.rating ? "fill-[#fbbf24] text-[#fbbf24]" : "fill-zinc-200 text-zinc-200"
                                    }`}
                                  />
                                ))}
                              </div>
                              <span className="text-[10px] text-zinc-400">
                                {review.relativePublishTimeDescription}
                              </span>
                            </div>
                          </div>
                        </div>
                        {review.text?.text && (
                          <p className="mt-3 text-[13px] leading-relaxed text-zinc-600 line-clamp-4">
                            {review.text.text}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {!loading && !place && (
          <div className="flex h-full items-center justify-center p-6">
            <p className="font-serif italic text-zinc-400">No se encontró información de este lugar.</p>
          </div>
        )}
      </div>
    </Slide>
  );
}
