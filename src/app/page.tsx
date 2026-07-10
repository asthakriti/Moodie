'use client'
// src/app/page.tsx  — Home: get location → pick mood

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { MOODS } from '@/lib/places'
import styles from './page.module.css'

type LocationState = 'idle' | 'loading' | 'granted' | 'denied'

export default function Home() {
  const router = useRouter()
  const [locState, setLocState] = useState<LocationState>('idle')
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null)
  const [hoveredMood, setHoveredMood] = useState<string | null>(null)

  // Try to restore saved coords
  useEffect(() => {
    const saved = sessionStorage.getItem('userCoords')
    if (saved) {
      setCoords(JSON.parse(saved))
      setLocState('granted')
    }
  }, [])

  function requestLocation() {
    setLocState('loading')
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const c = { lat: pos.coords.latitude, lng: pos.coords.longitude }
        setCoords(c)
        sessionStorage.setItem('userCoords', JSON.stringify(c))
        setLocState('granted')
      },
      () => {
        // Fallback: Lucknow city centre
        const c = { lat: 26.8467, lng: 80.9462 }
        setCoords(c)
        sessionStorage.setItem('userCoords', JSON.stringify(c))
        setLocState('denied')
      },
      { timeout: 8000 }
    )
  }

  function pickMood(moodId: string) {
    if (!coords) { requestLocation(); return }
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
        {locState === 'granted' && (
          <div className={styles.locGranted}>
            <span>📍</span> Using your current location
          </div>
        )}
        {locState === 'denied' && (
          <div className={styles.locDenied}>
            <span>📍</span> Using Lucknow centre (location denied)
          </div>
        )}
      </div>

      {/* Section title */}
      <div className={styles.sectionLabel}>What's your mood today?</div>

      {/* Mood grid */}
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

      <p className={styles.city}>📌 Lucknow, Uttar Pradesh</p>
    </main>
  )
}
