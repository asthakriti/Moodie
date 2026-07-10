'use client'
// src/app/mood/[moodId]/page.tsx — Subcategory picker

import { useRouter } from 'next/navigation'
import { getMoodConfig } from '@/lib/places'
import styles from './mood.module.css'

export default function MoodPage({
  params,
}: {
  params: {
    moodId: string
  }
}) {  const { moodId } = params
  const router = useRouter()
  const mood = getMoodConfig(moodId)

  function pickSubcategory(sub: string) {
    router.push(`/mood/${moodId}/${encodeURIComponent(sub)}`)
  }

  return (
    <main className={styles.main}>
      {/* Back */}
      <button className={styles.back} onClick={() => router.push('/')}>
        ← Back
      </button>

      {/* Mood hero */}
      <div className={styles.hero} style={{ '--mood-color': mood.color, '--mood-bg': mood.bg } as React.CSSProperties}>
        <span className={styles.emoji}>{mood.emoji}</span>
        <h1 className={styles.title}>{mood.label}</h1>
        <p className={styles.subtitle}>{mood.description}</p>
      </div>

      {/* Subcategory list */}
      <div className={styles.sectionLabel}>Choose a vibe</div>

      <div className={styles.subGrid}>
        {mood.subcategories.map((sub, i) => (
          <button
            key={sub}
            className={styles.subCard}
            style={{
              '--mood-color': mood.color,
              '--mood-bg': mood.bg,
              animationDelay: `${i * 70}ms`,
            } as React.CSSProperties}
            onClick={() => pickSubcategory(sub)}
          >
            <span className={styles.subLabel}>{sub}</span>
            <span className={styles.subArrow}>→</span>
          </button>
        ))}
      </div>
    </main>
  )
}
