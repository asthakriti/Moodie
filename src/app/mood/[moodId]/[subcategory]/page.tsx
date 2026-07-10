'use client'
// src/app/mood/[moodId]/[subcategory]/page.tsx

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { getMoodConfig, getPlaces, haversine, type Place, type PlaceWithDistance } from '@/lib/places'
import PlaceCard from '@/components/PlaceCard'
import styles from './places.module.css'

const PAGE_SIZE = 5
const COORDS_KEY = 'userCoords'
const COORDS_REAL_KEY = 'userCoordsIsReal'
const LUCKNOW_FALLBACK = { lat: 26.8467, lng: 80.9462 }

// If user is more than 50km from Lucknow → they are NOT in Lucknow
const LUCKNOW_MAX_DISTANCE_KM = 50

export default function PlacesPage({
  params,
}: {
params: {
  moodId: string
  subcategory: string
}}) {
  const { moodId, subcategory: rawSub } = params
  const subcategory = decodeURIComponent(rawSub)
  const router = useRouter()
  const mood = getMoodConfig(moodId)

  const [allPlaces, setAllPlaces] = useState<Place[]>([])
  const [results, setResults] = useState<PlaceWithDistance[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(0)
  const [loading, setLoading] = useState(true)
  const [locLoading, setLocLoading] = useState(true)
  const [usingFallback, setUsingFallback] = useState(false)
  const [userOutsideLucknow, setUserOutsideLucknow] = useState(false)
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null)

  // Load JSON data
  useEffect(() => {
    fetch('/data/lucknow_ALL_MOODS.json')
      .then((r) => r.json())
      .then((data: Place[]) => setAllPlaces(data))
      .catch(() => setAllPlaces([]))
  }, [])

  // Get coords
  useEffect(() => {
    const saved = sessionStorage.getItem(COORDS_KEY)
    const isReal = sessionStorage.getItem(COORDS_REAL_KEY) === 'true'

    if (saved && isReal) {
      const c = JSON.parse(saved)
      setCoords(c)
      setUsingFallback(false)
      // Check if user is outside Lucknow
      const distFromLucknow = haversine(c.lat, c.lng, LUCKNOW_FALLBACK.lat, LUCKNOW_FALLBACK.lng)
      setUserOutsideLucknow(distFromLucknow > LUCKNOW_MAX_DISTANCE_KM)
      setLocLoading(false)
    } else {
      if (!navigator.geolocation) {
        setCoords(LUCKNOW_FALLBACK)
        setUsingFallback(true)
        setLocLoading(false)
        return
      }
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const c = { lat: pos.coords.latitude, lng: pos.coords.longitude }
          sessionStorage.setItem(COORDS_KEY, JSON.stringify(c))
          sessionStorage.setItem(COORDS_REAL_KEY, 'true')
          setCoords(c)
          setUsingFallback(false)
          const distFromLucknow = haversine(c.lat, c.lng, LUCKNOW_FALLBACK.lat, LUCKNOW_FALLBACK.lng)
          setUserOutsideLucknow(distFromLucknow > LUCKNOW_MAX_DISTANCE_KM)
          setLocLoading(false)
        },
        () => {
          setCoords(LUCKNOW_FALLBACK)
          setUsingFallback(true)
          setLocLoading(false)
        },
        { timeout: 8000, maximumAge: 0 }
      )
    }
  }, [])

  // Run filter — if user outside Lucknow, always use Lucknow centre for distance sorting
  const runFilter = useCallback(
    (currentPage: number) => {
      if (!allPlaces.length || !coords || locLoading) return
      setLoading(true)

      // If user is outside Lucknow, sort by distance from Lucknow centre
      // so places are shown in a sensible order (not 900km away)
      const filterCoords = userOutsideLucknow ? LUCKNOW_FALLBACK : coords

      const { places, total: t } = getPlaces(
        allPlaces,
        filterCoords.lat,
        filterCoords.lng,
        moodId,
        subcategory,
        currentPage,
        PAGE_SIZE
      )
      setResults(places)
      setTotal(t)
      setLoading(false)
    },
    [allPlaces, coords, locLoading, userOutsideLucknow, moodId, subcategory]
  )

  useEffect(() => {
    runFilter(page)
  }, [runFilter, page])

  function loadMore() {
    setPage((p) => p + 1)
  }

  const hasMore = results.length < total

  return (
    <main className={styles.main}>
      {/* Nav */}
      <div className={styles.nav}>
        <button className={styles.back} onClick={() => router.push(`/mood/${moodId}`)}>
          ← {mood.label}
        </button>
      </div>

      {/* City lock banner — shown when user is outside Lucknow */}
      {userOutsideLucknow && !locLoading && (
        <div className={styles.cityLockBanner}>
          <span className={styles.cityLockIcon}>📌</span>
          <div>
            <div className={styles.cityLockTitle}>Modie is currently available only in Lucknow.</div>
            <div className={styles.cityLockSub}>Showing all Lucknow places — distances not applicable from your location.</div>
          </div>
        </div>
      )}

      {/* Fallback banner — shown when GPS denied */}
      {usingFallback && !locLoading && !userOutsideLucknow && (
        <div className={styles.fallbackBanner}>
          ⚠️ Location not available — showing distances from Lucknow centre
        </div>
      )}

      {/* Header */}
      <div
        className={styles.header}
        style={{ '--mood-color': mood.color, '--mood-bg': mood.bg } as React.CSSProperties}
      >
        <div className={styles.moodChip}>
          {mood.emoji} {mood.label}
        </div>
        <h1 className={styles.title}>{subcategory}</h1>
        {locLoading ? (
          <p className={styles.meta}>Getting your location…</p>
        ) : !loading ? (
          <p className={styles.meta}>
            {total === 0
              ? 'No places found'
              : userOutsideLucknow
              ? `${total} place${total !== 1 ? 's' : ''} in Lucknow`
              : `${total} place${total !== 1 ? 's' : ''} nearby`}
          </p>
        ) : null}
      </div>

      {/* Results */}
      <div className={styles.list}>
        {loading || locLoading ? (
          Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className={styles.skeleton} style={{ animationDelay: `${i * 80}ms` }} />
          ))
        ) : results.length === 0 ? (
          <div className={styles.empty}>
            <span className={styles.emptyEmoji}>🔍</span>
            <p>No places found for this vibe right now.</p>
            <button className={styles.backBtn} onClick={() => router.push(`/mood/${moodId}`)}>
              Try another subcategory
            </button>
          </div>
        ) : (
          results.map((place, i) => (
            <PlaceCard
              key={place.place_id}
              place={place}
              moodColor={mood.color}
              index={i}
              hideDistance={userOutsideLucknow}
            />
          ))
        )}
      </div>

      {/* Load more */}
      {!loading && !locLoading && hasMore && (
        <button
          className={styles.loadMore}
          style={{ '--mood-color': mood.color } as React.CSSProperties}
          onClick={loadMore}
        >
          Load more places ({total - results.length} remaining)
        </button>
      )}
    </main>
  )
}
