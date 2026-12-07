import { useEffect, useRef, useState, type ReactNode } from 'react'
import { cn } from '@/lib/utils'

interface ScaledPaperProps {
  paperWidthMm: number
  zoom?: number
  className?: string
  children: ReactNode
}

const MM_TO_PX = 96 / 25.4

/**
 * Shows a real-millimetre paper at a readable scale.
 *
 * The paper itself keeps its true mm width and never reflows; only the visual
 * transform changes. Print media resets the transform (see print.css), so the
 * same DOM is both the preview and the printed page.
 */
export default function ScaledPaper({ paperWidthMm, zoom = 1, className, children }: ScaledPaperProps) {
  const frameRef = useRef<HTMLDivElement>(null)
  const paperRef = useRef<HTMLDivElement>(null)
  const [frameWidth, setFrameWidth] = useState(0)
  const [paperHeight, setPaperHeight] = useState(0)

  useEffect(() => {
    if (!frameRef.current) return
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) setFrameWidth(entry.contentRect.width)
    })
    observer.observe(frameRef.current)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (!paperRef.current) return
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        setPaperHeight(entry.borderBoxSize?.[0]?.blockSize ?? entry.contentRect.height)
      }
    })
    observer.observe(paperRef.current)
    return () => observer.disconnect()
  }, [])

  const paperPx = paperWidthMm * MM_TO_PX
  const fitScale = frameWidth > 0 ? Math.min(1, frameWidth / paperPx) : 1
  const scale = fitScale * zoom

  return (
    <div ref={frameRef} className={cn('print-preview-frame w-full', className)}>
      <div
        className="print-preview-footprint mx-auto"
        style={{
          width: paperPx * scale,
          height: paperHeight > 0 ? paperHeight * scale : undefined,
        }}
      >
        <div
          ref={paperRef}
          className="print-preview-scale origin-top-left"
          style={{ width: `${paperWidthMm}mm`, transform: `scale(${scale})` }}
        >
          {children}
        </div>
      </div>
    </div>
  )
}
