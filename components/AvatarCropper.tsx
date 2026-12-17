'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

const SIZE = 300          // 預覽舞台大小
const OUT = 512           // 輸出頭像大小
const MIN = 1
const MAX = 5

export default function AvatarCropper({ file, onCancel, onDone }: {
  file: File
  onCancel: () => void
  onDone: (cropped: File) => void
}) {
  const [src] = useState(() => URL.createObjectURL(file))
  const imgRef = useRef<HTMLImageElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const [dims, setDims] = useState<{ w: number; h: number; base: number } | null>(null)
  const [scale, setScale] = useState(1)
  const [offset, setOffset] = useState({ x: 0, y: 0 })
  const dragRef = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null)
  const pinchRef = useRef<number | null>(null)

  useEffect(() => () => URL.revokeObjectURL(src), [src])

  const clampOffset = useCallback((x: number, y: number, s: number) => {
    if (!dims) return { x, y }
    const halfW = (dims.w * dims.base * s - SIZE) / 2
    const halfH = (dims.h * dims.base * s - SIZE) / 2
    return {
      x: Math.min(halfW, Math.max(-halfW, x)),
      y: Math.min(halfH, Math.max(-halfH, y)),
    }
  }, [dims])

  const applyScale = useCallback((next: number) => {
    const s = Math.min(MAX, Math.max(MIN, next))
    setScale(s)
    setOffset((o) => s === 1 ? { x: 0, y: 0 } : clampOffset(o.x, o.y, s))
  }, [clampOffset])

  useEffect(() => {
    const el = stageRef.current
    if (!el) return
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      applyScale(scale + (e.deltaY < 0 ? 0.2 : -0.2))
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [applyScale, scale])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel()
      if (e.key === '+' || e.key === '=') applyScale(scale + 0.25)
      if (e.key === '-') applyScale(scale - 0.25)
      if (e.key === '0') applyScale(1)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [applyScale, onCancel, scale])

  function onLoad() {
    const img = imgRef.current
    if (!img) return
    const w = img.naturalWidth, h = img.naturalHeight
    setDims({ w, h, base: Math.max(SIZE / w, SIZE / h) })
  }

  function onPointerDown(e: React.PointerEvent) {
    if (scale <= 1) return
    e.currentTarget.setPointerCapture(e.pointerId)
    dragRef.current = { x: e.clientX, y: e.clientY, ox: offset.x, oy: offset.y }
  }
  function onPointerMove(e: React.PointerEvent) {
    if (!dragRef.current) return
    const d = dragRef.current
    setOffset(clampOffset(d.ox + (e.clientX - d.x), d.oy + (e.clientY - d.y), scale))
  }
  function onPointerUp() { dragRef.current = null }

  function onTouchStart(e: React.TouchEvent) {
    if (e.touches.length === 2) {
      const a = e.touches[0], b = e.touches[1]
      pinchRef.current = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)
    }
  }
  function onTouchMove(e: React.TouchEvent) {
    if (e.touches.length === 2 && pinchRef.current) {
      e.preventDefault()
      const a = e.touches[0], b = e.touches[1]
      const dist = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)
      applyScale(scale * (dist / pinchRef.current))
      pinchRef.current = dist
    }
  }
  function onTouchEnd() { pinchRef.current = null }

  function confirm() {
    const img = imgRef.current
    if (!img || !dims) return
    const unit = dims.base * scale
    const side = SIZE / unit
    let sx = dims.w / 2 - (SIZE / 2 + offset.x) / unit
    let sy = dims.h / 2 - (SIZE / 2 + offset.y) / unit
    sx = Math.min(dims.w - side, Math.max(0, sx))
    sy = Math.min(dims.h - side, Math.max(0, sy))

    const canvas = document.createElement('canvas')
    canvas.width = OUT; canvas.height = OUT
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.drawImage(img, sx, sy, side, side, 0, 0, OUT, OUT)
    canvas.toBlob((blob) => {
      if (!blob) return
      onDone(new File([blob], 'avatar.jpg', { type: 'image/jpeg' }))
    }, 'image/jpeg', 0.9)
  }

  return (
    <div className="cropper-mask" onClick={onCancel}>
      <div className="cropper" onClick={(e) => e.stopPropagation()}>
        <div className="cropper-head">
          <b>調整頭像</b>
          <button className="dialog-x" onClick={onCancel} aria-label="關閉">✕</button>
        </div>
        <p className="cropper-tip">滾輪／雙指縮放，拖動移動，裁剪成圓形頭像</p>

        <div className="cropper-stage-wrap">
          <div
            className="cropper-stage"
            ref={stageRef}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
            onTouchStart={onTouchStart}
            onTouchMove={onTouchMove}
            onTouchEnd={onTouchEnd}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              ref={imgRef}
              src={src}
              alt="頭像裁剪預覽"
              onLoad={onLoad}
              draggable={false}
              style={{
                width: dims ? dims.w * dims.base : '100%',
                height: dims ? dims.h * dims.base : '100%',
                transform: `translate(-50%, -50%) translate(${offset.x}px, ${offset.y}px) scale(${scale})`,
              }}
            />
          </div>
          <div className="cropper-ring" />
        </div>

        <div className="cropper-controls">
          <button onClick={() => applyScale(scale - 0.25)} aria-label="縮小">−</button>
          <span>{Math.round(scale * 100)}%</span>
          <button onClick={() => applyScale(scale + 0.25)} aria-label="放大">＋</button>
          <button onClick={() => applyScale(1)}>還原</button>
        </div>

        <div className="cropper-actions">
          <button className="btn btn-outline" onClick={onCancel}>取消</button>
          <button className="btn" onClick={confirm} disabled={!dims}>使用呢張</button>
        </div>
      </div>
    </div>
  )
}
