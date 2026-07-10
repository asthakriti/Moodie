'use client'
// src/app/page.tsx — Fixed location handling

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { MOODS } from '@/lib/places'
import styles from './page.module.css'

type LocationState = 'idle' | 'loading' | 'granted' | 'denied'

// Key used to flag that stored coords are real GPS, not fallback
const COORDS_KEY = 'userCoords'
const COORDS_REAL_KEY = 'userCoordsIsReal'

export default function Home() {
  const router = useRouter()
  const [locState, setLocState] = useState<LocationState>('idle')
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null)
  const [hoveredMood, setHoveredMood] = useState<string | null>(null)

  // On mount: only restore coords if they were REAL GPS, not fallback
  useEffect(() => {
    const saved = sessionStorage.getItem(COORDS_KEY)
    const isReal = sessionStorage.getItem(COORDS_REAL_KEY) === 'true'

    if (saved && isReal) {
      // Real GPS coords from a previous session — safe to reuse
      setCoords(JSON.parse(saved))
      setLocState('granted')
    } else {
      // No real coords — clear any stale fallback and ask user
      sessionStorage.removeItem(COORDS_KEY)
      sessionStorage.removeItem(COORDS_REAL_KEY)
      setLocState('idle')
      // Auto-request location on page load
      requestLocation()
    }
  }, [])

  function requestLocation() {
    if (!navigator.geolocation) {
      // Browser doesn't support geolocation
      setLocState('denied')
      return
    }

    setLocState('loading')

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        // ✅ Real GPS — save with flag
        const c = { lat: pos.coords.latitude, lng: pos.coords.longitude }
        setCoords(c)
        sessionStorage.setItem(COORDS_KEY, JSON.stringify(c))
        sessionStorage.setItem(COORDS_REAL_KEY, 'true')
        setLocState('granted')
      },
      (err) => {
        // ❌ User denied or error
        // Do NOT save fallback as real coords
        // Just mark as denied — subcategory page will ask again or use fallback clearly
        console.warn('Geolocation error:', err.message)
        setCoords(null)
        sessionStorage.removeItem(COORDS_KEY)
        sessionStorage.removeItem(COORDS_REAL_KEY)
        setLocState('denied')
      },
      {
        timeout: 10000,
        maximumAge: 0,          // never use cached position
        enableHighAccuracy: true,
      }
    )
  }

  function pickMood(moodId: string) {
    if (locState === 'loading') return   // wait for GPS to finish
    if (locState === 'idle') {
      requestLocation()
      return
    }
    // granted or denied — both are fine, subcategory page handles it
    router.push(`/mood/${moodId}`)
  }

  return (
    <main className={styles.main}>
      {/* Header */}
      <header className={styles.header}>
        <div className={styles.logo}>modie</div>
        <p className={styles.tagline}>Lucknow, by mood.</p>
      </header>

      {/* Location bar */}
      <div className={styles.locBar}>
        {locState === 'idle' && (
          <button className={styles.locBtn} onClick={requestLocation}>
            <span className={styles.locIcon}>◎</span>
            Allow location for better results
          </button>
        )}
        {locState === 'loading' && (
          <div className={styles.locLoading}>
            <span className={styles.spinner} /> Finding your location…
          </div>
        )}
        {locState === 'granted' && coords && (
          <div className={styles.locGranted}>
            <span>📍</span> Using your real GPS location
            <button className={styles.retryBtn} onClick={requestLocation}>↺ Refresh</button>
          </div>
        )}
        {locState === 'denied' && (
          <div className={styles.locDenied}>
            <span>⚠️</span> Location denied — distances will be based on Lucknow centre
            <button className={styles.retryBtn} onClick={requestLocation}>Try again</button>
          </div>
        )}
      </div>

      {/* Block mood cards while loading GPS */}
      {locState === 'loading' && (
        <div className={styles.locWaiting}>
          Waiting for your location before showing results…
        </div>
      )}

      {/* Section title */}
      {locState !== 'loading' && (
        <>
          <div className={styles.sectionLabel}>What's your mood today?</div>
          <div className={styles.moodGrid}>
            {MOODS.map((mood, i) => (
              <button
                key={mood.id}
                className={styles.moodCard}
                style={{
                  '--mood-color': mood.color,
                  '--mood-bg': mood.bg,
                  animationDelay: `${i * 60}ms`,
                } as React.CSSProperties}
                onClick={() => pickMood(mood.id)}
                onMouseEnter={() => setHoveredMood(mood.id)}
                onMouseLeave={() => setHoveredMood(null)}
                data-active={hoveredMood === mood.id}
              >
                <span className={styles.moodEmoji}>{mood.emoji}</span>
                <span className={styles.moodLabel}>{mood.label}</span>
                <span className={styles.moodDesc}>{mood.description}</span>
                <span className={styles.moodArrow}>→</span>
              </button>
            ))}
          </div>
        </>
      )}

      <p className={styles.city}>📌 Lucknow, Uttar Pradesh</p>
    </main>
  )
}
