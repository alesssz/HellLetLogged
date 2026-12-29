'use client'

import type { ComponentProps } from 'react'
import { landscapeOf } from '@/lib/landscapes'
import { cn } from '@/lib/utils'
import { useSession } from './session'

/** The picture that stands for a map. */
export function Landscape({ map, className, ...props }: ComponentProps<'img'> & { map: string }) {
  const { src, mirrored } = landscapeOf(map, useSession().lists.map)
  return <img src={src} alt="" className={cn('object-cover object-[65%]', mirrored && '-scale-x-100', className)} {...props} />
}
