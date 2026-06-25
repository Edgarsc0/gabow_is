const PLACES_BASE_URL = "https://places.googleapis.com/v1/places";

const FIELD_MASK = [
  "id",
  "displayName",
  "formattedAddress",
  "photos",
  "types",
  "rating",
  "userRatingCount",
  "priceLevel",
  "nationalPhoneNumber",
  "websiteUri",
  "regularOpeningHours",
  "currentOpeningHours.openNow",
  "businessStatus",
  "editorialSummary",
  "reviews",
  "takeout",
  "delivery",
  "dineIn"
].join(",");

export async function GET(request) {
  const placeId = request.nextUrl.searchParams.get("placeId");
  if (!placeId || !placeId.trim()) {
    return Response.json({ error: "placeId is required" }, { status: 400 });
  }

  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_GEOCODING_API_KEY;

  const res = await fetch(`${PLACES_BASE_URL}/${placeId}`, {
    headers: {
      "X-Goog-Api-Key": apiKey,
      "X-Goog-FieldMask": FIELD_MASK,
      "Accept-Language": "es"
    },
  });

  if (!res.ok) {
    return Response.json({ error: `places failed: ${res.status}` }, { status: 502 });
  }

  const data = await res.json();

  const photoUrls = (data.photos ?? []).slice(0, 8).map(
    (photo) => `https://places.googleapis.com/v1/${photo.name}/media?maxWidthPx=800&key=${apiKey}`
  );

  return Response.json({
    placeId: data.id,
    name: data.displayName?.text ?? "",
    address: data.formattedAddress ?? "",
    types: data.types ?? [],
    rating: data.rating ?? null,
    userRatingCount: data.userRatingCount ?? null,
    priceLevel: data.priceLevel ?? null,
    phone: data.nationalPhoneNumber ?? null,
    website: data.websiteUri ?? null,
    openingHours: data.regularOpeningHours?.weekdayDescriptions ?? [],
    openNow: data.currentOpeningHours?.openNow ?? null,
    businessStatus: data.businessStatus ?? null,
    summary: data.editorialSummary?.text ?? null,
    photos: photoUrls,
    reviews: data.reviews ?? [],
    takeout: data.takeout ?? null,
    delivery: data.delivery ?? null,
    dineIn: data.dineIn ?? null,
  });
}
