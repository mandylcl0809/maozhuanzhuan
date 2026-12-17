'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

type Props = {
  images: string[]
  initialIndex?: number
  title?: string
  onClose: () => void
}

const MIN = 1
const MAX = 5

export default function ImageViewer({ images, initialIndex = 0, title, onClose }: Props) {
  const [index, setIndex] = useState(initialIndex)
  const [scale, setScale] = useState(1)
  const [offset, setOffset] = useState({ x: 0, y: 0 })
  const stageRef = useRef<HTMLDivElement>(null)
  const pinchRef = useRef<number | null>(null)
  const panRef = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null)

  const reset = useCallback(() => { setScale(1); setOffset({ x: 0, y: 0 }) }, [])

  const zoom = useCallback((delta: number) => {
    setScale((s) => {
      const next = Math.min(MAX, Math.max(MIN, s + delta))
      if (next === 1) setOffset({ x: 0, y: 0 })
      return next
    })
  }, [])

  const go = useCallback((dir: number) => {
    setIndex((i) => (i + dir + images.length) % images.length)
    reset()
  }, [images.length, reset])

  // 滾輪縮放（必須用非 passive listener 先 preventDefault 得到）
  useEffect(() => {
    const el = stageRef.current
    if (!el) return
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      setScale((s) => {
        const next = Math.min(MAX, Math.max(MIN, s + (e.deltaY < 0 ? 0.25 : -0.25)))
        if (next === 1) setOffset({ x: 0, y: 0 })
        return next
      })
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [])

  // 鍵盤操作 + 鎖背景捲動
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowRight' && images.length > 1) go(1)
      if (e.key === 'ArrowLeft' && images.length > 1) go(-1)
      if (e.key === '+' || e.key === '=') zoom(0.25)
      if (e.key === '-') zoom(-0.25)
      if (e.key === '0') reset()
    }
    document.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [go, images.length, onClose, reset, zoom])

  // 手机雙指 pinch zoom + 單指拖動
  function onTouchStart(e: React.TouchEvent) {
    if (e.touches.length === 2) {
      const a = e.touches[0], b = e.touches[1]
      pinchRef.current = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)
      panRef.current = null
    } else if (e.touches.length === 1 && scale > 1) {
      const t = e.touches[0]
      panRef.current = { x: t.clientX, y: t.clientY, ox: offset.x, oy: offset.y }
    }
  }
  function onTouchMove(e: React.TouchEvent) {
    if (e.touches.length === 2 && pinchRef.current) {
      e.preventDefault()
      const a = e.touches[0], b = e.touches[1]
      const dist = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)
      const ratio = dist / pinchRef.current
      pinchRef.current = dist
      setScale((s) => Math.min(MAX, Math.max(MIN, s * ratio)))
    } else if (e.touches.length === 1 && panRef.current) {
      const t = e.touches[0]
      setOffset({
        x: panRef.current.ox + (t.clientX - panRef.current.x),
        y: panRef.current.oy + (t.clientY - panRef.current.y),
      })
    }
  }
  function onTouchEnd() { pinchRef.current = null; panRef.current = null }

  // 滑鼠拖動平移
  function onMouseDown(e: React.MouseEvent) {
    if (scale <= 1) return
    panRef.current = { x: e.clientX, y: e.clientY, ox: offset.x, oy: offset.y }
  }
  function onMouseMove(e: React.MouseEvent) {
    if (!panRef.current || scale <= 1) return
    setOffset({
      x: panRef.current.ox + (e.clientX - panRef.current.x),
      y: panRef.current.oy + (e.clientY - panRef.current.y),
    })
  }
  function onMouseUp() { panRef.current = null }

  const img = images[index]

  return (
    <div className="image-viewer" onClick={onClose} role="dialog" aria-modal="true" aria-label="相片預覽">
      <div className="viewer-top">
        <span>{title ? `${title} · ` : ''}{index + 1} / {images.length}</span>
        <button onClick={onClose} aria-label="關閉">✕</button>
      </div>

      <div
        className="viewer-stage"
        ref={stageRef}
        onClick={(e) => e.stopPropagation()}
        onDoubleClick={() => { if (scale > 1) reset(); else setScale(2.5) }}
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
        onMouseDown={onMouseDown}
        onMouseMove={onMouseMove}
        onMouseUp={onMouseUp}
        onMouseLeave={onMouseUp}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={img} alt={title || '相片'}
          draggable={false}
          style={{ transform: `translate(${offset.x}px, ${offset.y}px) scale(${scale})` }} />
      </div>

      <div className="viewer-controls" onClick={(e) => e.stopPropagation()}>
        {images.length > 1 && <button onClick={() => go(-1)} aria-label="上一張">◀</button>}
        <button onClick={() => zoom(-0.5)} aria-label="縮小">−</button>
        <span className="viewer-scale">{Math.round(scale * 100)}%</span>
        <button onClick={() => zoom(0.5)} aria-label="放大">＋</button>
        <button onClick={reset} aria-label="還原">1:1</button>
        {images.length > 1 && <button onClick={() => go(1)} aria-label="下一張">▶</button>}
      </div>
      <p className="viewer-tip">滾輪／雙指縮放 · 拖動移動 · 雙擊切換 · Esc 關閉</p>
    </div>
  )
}
