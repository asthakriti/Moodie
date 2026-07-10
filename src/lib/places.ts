// src/lib/places.ts
// ─────────────────────────────────────────────────────────────────────────────
// All data logic lives here:
//   loadAllPlaces()   → reads lucknow_ALL_MOODS.json
//   getPlaces()       → filters by mood+subcategory, sorts by distance
//   haversine()       → distance between two lat/lng points (km)
//   extractArea()     → pulls area name from Google address string
// ─────────────────────────────────────────────────────────────────────────────

export interface Place {
  place_id: string
  name: string
  mood: string
  subcategory: string
  types: string[]
  summary: string
  rating: number | null
  rating_count: number | null
  price_level: string | null
  address: string
  latitude: number
  longitude: number
  opening_hours: string[] | null
  phone: string | null
  website: string | null
  photo_refs: string[]
  reviews: { text: string; language: string }[]
  // computed at runtime
  distance?: number
  area?: string
  maps_url?: string
  is_active?: boolean
}

export interface PlaceWithDistance extends Place {
  distance: number
  area: string
  maps_url: string
}

// ── Mood config ───────────────────────────────────────────────────────────────

export const MOODS = [
  {
    id: "Romantic",
    label: "Romantic",
    emoji: "🌹",
    description: "Parks, cafes & pretty spots",
    color: "#E8547A",
    bg: "#FFF0F4",
    subcategories: [
      "Romantic Cafes",
      "Romantic Dining",
      "Parks & Walks",
      "Heritage & Photogenic Spots",
      "Fun Couple Activities",
    ],
  },
  {
    id: "Foodie",
    label: "Foodie",
    emoji: "🍜",
    description: "Street food, cafes & dining",
    color: "#E07B39",
    bg: "#FFF5EE",
    subcategories: [
      "Street Food",
      "Cafes & Desserts",
      "Restaurants & Dining",
      "Buffet & Barbeque",
      "Mall Food Courts",
    ],
  },
  {
    id: "Shopping",
    label: "Shopping",
    emoji: "🛍️",
    description: "Markets, malls & boutiques",
    color: "#7C5CBF",
    bg: "#F5F0FF",
    subcategories: [
      "Street Markets",
      "Ethnic & Specialty",
      "Malls",
      "Fashion & Lifestyle",
    ],
  },
  {
    id: "Peace_Calm",
    label: "Peace & Calm",
    emoji: "🌿",
    description: "Parks, rivers & quiet spots",
    color: "#2E9E6B",
    bg: "#EDFAF4",
    subcategories: [
      "Parks & Nature",
      "Riverside & Sunset",
      "Quiet Heritage",
      "Calm Cafes",
    ],
  },
  {
    id: "Adventurous",
    label: "Adventurous",
    emoji: "⚡",
    description: "Thrills, games & day trips",
    color: "#D4A017",
    bg: "#FFFBEE",
    subcategories: [
      "Amusement & Water Parks",
      "Outdoor Activities",
      "Indoor Games & Entertainment",
      "Day Trip Nearby",
    ],
  },
]

export function getMoodConfig(moodId: string) {
  return MOODS.find((m) => m.id === moodId) ?? MOODS[0]
}

// ── Haversine ────────────────────────────────────────────────────────────────

export function haversine(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371
  const dLat = ((lat2 - lat1) * Math.PI) / 180
  const dLng = ((lng2 - lng1) * Math.PI) / 180
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2
  return R * 2 * Math.asin(Math.sqrt(a))
}

// ── Area extractor ────────────────────────────────────────────────────────────
// Google addresses look like "Shop 2, ABC Rd, Hazratganj, Lucknow, UP 226001"
// We grab the part just before "Lucknow"

export function extractArea(address: string): string {
  if (!address) return "Lucknow"
  const parts = address.split(",").map((s) => s.trim())
  const lkoIdx = parts.findIndex((p) =>
    p.toLowerCase().includes("lucknow")
  )
  if (lkoIdx > 1) return parts[lkoIdx - 1]
  if (lkoIdx === 1) return parts[0]
  return "Lucknow"
}

// ── Maps URL ──────────────────────────────────────────────────────────────────

export function mapsUrl(place: Place): string {
  if (place.latitude && place.longitude) {
    return `https://www.google.com/maps/search/?api=1&query=${place.latitude},${place.longitude}`
  }
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place.name + " Lucknow")}`
}

// ── Price label ───────────────────────────────────────────────────────────────

export function priceLabel(level: string | null): string {
  const map: Record<string, string> = {
    PRICE_LEVEL_FREE: "Free",
    PRICE_LEVEL_INEXPENSIVE: "₹",
    PRICE_LEVEL_MODERATE: "₹₹",
    PRICE_LEVEL_EXPENSIVE: "₹₹₹",
    PRICE_LEVEL_VERY_EXPENSIVE: "₹₹₹₹",
  }
  return level ? (map[level] ?? "") : ""
}

// ── Main query function ───────────────────────────────────────────────────────

export function getPlaces(
  allPlaces: Place[],
  userLat: number,
  userLng: number,
  mood: string,
  subcategory: string,
  page = 0,
  pageSize = 5
): {
  places: PlaceWithDistance[]
  total: number
  radiusUsed: number
} {
  // 1. Filter by mood + subcategory
  const filtered = allPlaces.filter(
    (p) =>
      p.mood === mood &&
      p.subcategory === subcategory &&
      p.is_active !== false &&
      p.latitude &&
      p.longitude
  )

  // 2. Add computed fields
  const withMeta: PlaceWithDistance[] = filtered.map((p) => ({
    ...p,
    distance: haversine(userLat, userLng, p.latitude, p.longitude),
    area: extractArea(p.address),
    maps_url: mapsUrl(p),
  }))

  // 3. Try 5km first, expand to 8km if fewer than 3 results
  let nearby = withMeta.filter((p) => p.distance <= 5)
  let radiusUsed = 5
  if (nearby.length < 3) {
    nearby = withMeta.filter((p) => p.distance <= 8)
    radiusUsed = 8
  }
  // If still nothing, show all sorted by distance
  if (nearby.length === 0) {
    nearby = withMeta
    radiusUsed = 999
  }

  // 4. Sort: distance first, then rating
  nearby.sort((a, b) => a.distance - b.distance || (b.rating ?? 0) - (a.rating ?? 0))

  // 5. Paginate
  const total = nearby.length
  const places = nearby.slice(0, (page + 1) * pageSize)

  return { places, total, radiusUsed }
}
