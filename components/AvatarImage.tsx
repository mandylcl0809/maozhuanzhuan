'use client'

import { useState } from 'react'
import ImageViewer from './ImageViewer'

/** 頭像：有相片就點擊開大圖（可縮放）；冇相片就顯示首字母 */
export default function AvatarImage({ src, name, className = 'avatar', style }: {
  src: string | null | undefined
  name: string
  className?: string
  style?: React.CSSProperties
}) {
  const [open, setOpen] = useState(false)

  if (!src) {
    return <span className={className} style={style}>{(name || '毛')[0]}</span>
  }

  return (
    <>
      <span
        className={`${className} avatar-click`}
        style={style}
        role="button"
        tabIndex={0}
        title="點擊查看大圖"
        onClick={(e) => { e.preventDefault(); e.stopPropagation(); setOpen(true) }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault(); e.stopPropagation(); setOpen(true)
          }
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt={name} />
      </span>
      {open && (
        <ImageViewer images={[src]} title={`${name} 的頭像`} onClose={() => setOpen(false)} />
      )}
    </>
  )
}
