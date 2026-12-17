/** Accept only ordinary web URLs for outbound map links; never pass arbitrary schemes to href. */
export function safeHttpUrl(value: string | null | undefined): string | null {
  if (!value?.trim()) return null;
  const raw = value.trim();
  const candidate = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
  try {
    const url = new URL(candidate);
    return url.protocol === "https:" || url.protocol === "http:" ? url.toString() : null;
  } catch {
    return null;
  }
}

export interface MapDestination {
  name_en: string | null;
  area: string | null;
  maps_url: string | null;
  latitude: number | null;
  longitude: number | null;
}

export function directionsUrl(place: MapDestination): string {
  const hasCoordinates =
    typeof place.latitude === "number" &&
    Number.isFinite(place.latitude) &&
    place.latitude >= -90 &&
    place.latitude <= 90 &&
    typeof place.longitude === "number" &&
    Number.isFinite(place.longitude) &&
    place.longitude >= -180 &&
    place.longitude <= 180;

  if (hasCoordinates) {
    const destination = `${place.latitude},${place.longitude}`;
    return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destination)}`;
  }

  const mapLink = safeHttpUrl(place.maps_url);
  if (mapLink) return mapLink;

  const query = [place.name_en, place.area, "Al Dhafra UAE"].filter(Boolean).join(" ");
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}
