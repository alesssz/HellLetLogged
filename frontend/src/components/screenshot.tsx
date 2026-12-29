'use client'

import { useState, type MouseEvent } from 'react'
import type { Field } from '@/lib/draft'
import { cn } from '@/lib/utils'
import type { Area } from '@/reader/layout'

const ZOOM = 2.2
const inside = (share: number) => Math.min(Math.max(share, 0), 1)
const percent = (share: number) => `${share * 100}%`

export interface Picture {
  url: string
  name: string
  /** Where it shows a field, when the reader knows the screen. */
  areaOf?: (field: Field) => Area | null
}

/** The images of a match. The one that shows the field being filled in opens by itself, enlarged there or where the pointer goes. */
export function Screenshot({ pictures, field }: { pictures: Picture[], field: Field | null }) {
  const [chosen, setChosen] = useState<{ index: number, field: Field | null }>({ index: 0, field: null })
  const [pointer, setPointer] = useState<{ x: number, y: number } | null>(null)
  const showing = pictures.findIndex(({ areaOf }) => field && areaOf?.(field))
  const open = showing < 0 || chosen.field === field ? chosen.index : showing
  const picture = pictures[open]
  const area = (field && picture?.areaOf?.(field)) ?? null

  // The point that stays still while the image grows, so that the area ends near the middle.
  const still = (from: number, to: number) => inside(((from + to) / 2 * ZOOM - 0.5) / (ZOOM - 1))
  const point = pointer ?? (area && { x: still(area.left, area.right), y: still(area.top, area.bottom) })

  const follow = ({ currentTarget, clientX, clientY }: MouseEvent) => {
    const { left, top, width, height } = currentTarget.getBoundingClientRect()
    setPointer({ x: inside((clientX - left) / width), y: inside((clientY - top) / height) })
  }

  return (
    <div className="flex flex-col gap-3 self-start lg:sticky lg:top-24">
      {pictures.length > 1 && (
        <div className="flex flex-wrap gap-2">
          {pictures.map(({ url, name }, index) => (
            <button
              key={url}
              type="button"
              aria-pressed={index === open}
              className="cursor-pointer rounded-full px-4 py-1.5 text-base text-muted-foreground aria-pressed:bg-raised aria-pressed:text-foreground"
              onClick={() => setChosen({ index, field })}
            >
              {name}
            </button>
          ))}
        </div>
      )}
      <button
        type="button"
        aria-label={pointer ? 'Show the whole image' : 'Enlarge the image'}
        className={cn('block w-full overflow-hidden rounded-2xl bg-black', pointer ? 'cursor-zoom-out' : 'cursor-zoom-in')}
        onClick={event => pointer ? setPointer(null) : follow(event)}
        onMouseMove={event => pointer && follow(event)}
        onMouseLeave={() => setPointer(null)}
      >
        <span
          className="relative block transition-transform duration-200 motion-reduce:transition-none"
          style={point ? { transform: `scale(${ZOOM})`, transformOrigin: `${percent(point.x)} ${percent(point.y)}` } : undefined}
        >
          <img src={picture?.url} alt="Your screenshot" className="block w-full" />
          {area && (
            <span
              className="absolute rounded-sm outline-2 outline-primary"
              style={{ left: percent(area.left), top: percent(area.top), width: percent(area.right - area.left), height: percent(area.bottom - area.top) }}
            />
          )}
        </span>
      </button>
    </div>
  )
}
