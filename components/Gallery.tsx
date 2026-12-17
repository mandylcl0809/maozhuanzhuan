'use client'

import { useState } from 'react'

const EMOJI: Record<string, string> = { dog: '🐶', cat: '🐱', small: '🐹' }

export default function Gallery({ images, petType, title }: {
  images: string[]; petType: string; title: string
}) {
  const [active, setActive] = useState(0)
  const hasImages = images && images.length > 0

  return (
    <div>
      <div className="gallery-main">
        {hasImages ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={images[active]} alt={title} />
        ) : (
          <span className="ph-emoji">{EMOJI[petType] || '🐾'}</span>
        )}
      </div>
      {hasImages && images.length > 1 && (
        <div className="gallery-thumbs">
          {images.map((src, i) => (
            <button key={i} className={`thumb ${i === active ? 'active' : ''}`}
              onClick={() => setActive(i)} aria-label={`照片 ${i + 1}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
