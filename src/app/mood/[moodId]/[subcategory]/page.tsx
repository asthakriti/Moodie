'use client'
// src/app/mood/[moodId]/[subcategory]/page.tsx
// Loads all places, filters by mood+subcategory, sorts by user distance

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { getMoodConfig, getPlaces, type Place, type PlaceWithDistance } from '@/lib/places'
import PlaceCard from '@/components/PlaceCard'
import styles from './places.module.css'

const PAGE_SIZE = 5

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
  const [radiusUsed, setRadiusUsed] = useState(5)
  const [page, setPage] = useState(0)
  const [loading, setLoading] = useState(true)
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null)

  // Load data once
  useEffect(() => {
    fetch('/data/lucknow_ALL_MOODS.json')
      .then((r) => r.json())
      .then((data: Place[]) => setAllPlaces(data))
      .catch(() => setAllPlaces([]))
  }, [])

  // Get coords
  useEffect(() => {
    const saved = sessionStorage.getItem('userCoords')
    if (saved) {
      setCoords(JSON.parse(saved))
    } else {
      // fallback to Lucknow centre
      setCoords({ lat: 26.8467, lng: 80.9462 })
    }
  }, [])

  // Run filter whenever data or coords ready
  const runFilter = useCallback(
    (currentPage: number) => {
      if (!allPlaces.length || !coords) return
      setLoading(true)
      const { places, total: t, radiusUsed: r } = getPlaces(
        allPlaces,
        coords.lat,
        coords.lng,
        moodId,
        subcategory,
        currentPage,
        PAGE_SIZE
      )
      setResults(places)
      setTotal(t)
      setRadiusUsed(r)
      setLoading(false)
    },
    [allPlaces, coords, moodId, subcategory]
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

      {/* Header */}
      <div
        className={styles.header}
        style={{ '--mood-color': mood.color, '--mood-bg': mood.bg } as React.CSSProperties}
      >
        <div className={styles.moodChip}>
          {mood.emoji} {mood.label}
        </div>
        <h1 className={styles.title}>{subcategory}</h1>
        {!loading && (
          <p className={styles.meta}>
            {total === 0
              ? 'No places found nearby'
              : `${total} place${total !== 1 ? 's' : ''} within ${radiusUsed === 999 ? 'Lucknow' : `${radiusUsed} km`}`}
          </p>
        )}
      </div>

      {/* Results */}
      <div className={styles.list}>
        {loading ? (
          // Skeleton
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
            />
          ))
        )}
      </div>

      {/* Load more */}
      {!loading && hasMore && (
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
