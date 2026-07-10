'use client'
// src/components/PlaceCard.tsx

import { useState } from 'react'
import { type PlaceWithDistance, priceLabel } from '@/lib/places'
import styles from './PlaceCard.module.css'

interface Props {
  place: PlaceWithDistance
  moodColor: string
  index: number
}

export default function PlaceCard({ place, moodColor, index }: Props) {
  const [expanded, setExpanded] = useState(false)

  const stars = place.rating ? '★'.repeat(Math.round(place.rating)) + '☆'.repeat(5 - Math.round(place.rating)) : null
  const price = priceLabel(place.price_level)
  const distLabel = place.distance < 1
    ? `${Math.round(place.distance * 1000)} m`
    : `${place.distance.toFixed(1)} km`

  const isOpenNow = (() => {
    if (!place.opening_hours?.length) return null
    const day = new Date().toLocaleString('en-US', { weekday: 'long' })
    return place.opening_hours.some((h) => h.startsWith(day))
  })()

  return (
    <div
      className={styles.card}
      style={{
        '--mood-color': moodColor,
        animationDelay: `${index * 60}ms`,
      } as React.CSSProperties}
    >
      {/* Main row */}
      <div className={styles.main}>
        {/* Left: info */}
        <div className={styles.info}>
          <h3 className={styles.name}>{place.name}</h3>

          <div className={styles.meta}>
            {place.rating && (
              <span className={styles.rating}>
                ⭐ {place.rating.toFixed(1)}
                {place.rating_count && (
                  <span className={styles.ratingCount}>
                    ({place.rating_count > 999
                      ? `${(place.rating_count / 1000).toFixed(1)}k`
                      : place.rating_count})
                  </span>
                )}
              </span>
            )}
            {price && <span className={styles.price}>{price}</span>}
            <span className={styles.dist}>📍 {distLabel}</span>
          </div>

          <div className={styles.area}>{place.area}</div>

          {place.summary && (
            <p className={styles.summary}>{place.summary}</p>
          )}
        </div>

        {/* Right: actions */}
        <div className={styles.actions}>
          <a
            href={place.maps_url}
            target="_blank"
            rel="noopener noreferrer"
            className={styles.mapsBtn}
            title="Open in Google Maps"
          >
            ↗
          </a>
          <button
            className={styles.expandBtn}
            onClick={() => setExpanded((e) => !e)}
            title={expanded ? 'Less info' : 'More info'}
          >
            {expanded ? '↑' : '↓'}
          </button>
        </div>
      </div>

      {/* Expanded details */}
      {expanded && (
        <div className={styles.details}>
          {place.address && (
            <div className={styles.detailRow}>
              <span className={styles.detailIcon}>📌</span>
              <span>{place.address}</span>
            </div>
          )}
          {place.phone && (
            <div className={styles.detailRow}>
              <span className={styles.detailIcon}>📞</span>
              <a href={`tel:${place.phone}`} className={styles.link}>{place.phone}</a>
            </div>
          )}
          {place.website && (
            <div className={styles.detailRow}>
              <span className={styles.detailIcon}>🌐</span>
              <a href={place.website} target="_blank" rel="noopener noreferrer" className={styles.link}>
                {place.website.replace(/^https?:\/\//, '').split('/')[0]}
              </a>
            </div>
          )}
          {place.opening_hours && place.opening_hours.length > 0 && (
            <div className={styles.hours}>
              <div className={styles.hoursLabel}>Opening hours</div>
              {place.opening_hours.map((h, i) => (
                <div key={i} className={styles.hourRow}>{h}</div>
              ))}
            </div>
          )}
          {place.reviews && place.reviews.length > 0 && (
            <div className={styles.reviewSection}>
              <div className={styles.hoursLabel}>What people say</div>
              {place.reviews.slice(0, 2).map((r, i) => (
                r.text ? (
                  <p key={i} className={styles.review}>"{r.text.slice(0, 180)}{r.text.length > 180 ? '…' : ''}"</p>
                ) : null
              ))}
            </div>
          )}
          <a
            href={place.maps_url}
            target="_blank"
            rel="noopener noreferrer"
            className={styles.fullMapsBtn}
          >
            Open in Google Maps →
          </a>
        </div>
      )}
    </div>
  )
}
