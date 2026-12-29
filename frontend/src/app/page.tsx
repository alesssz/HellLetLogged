'use client'

import { useRouter } from 'next/navigation'
import { useEffect } from 'react'

/** Goes to the first page from the browser: only there is it known who is signed in. */
export default function HomePage() {
  const router = useRouter()
  useEffect(() => router.replace('/matches'), [router])
  return null
}
