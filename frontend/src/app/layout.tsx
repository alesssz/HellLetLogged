import type { Metadata } from 'next'
import { Saira_Stencil, Sofia_Sans, Sofia_Sans_Extra_Condensed } from 'next/font/google'
import type { ReactNode } from 'react'
import { SessionGate } from '@/components/session'
import './globals.css'

const text = Sofia_Sans({ subsets: ['latin', 'latin-ext'], variable: '--font-text' })
const titles = Sofia_Sans_Extra_Condensed({ subsets: ['latin', 'latin-ext'], variable: '--font-titles' })
// Next.js has no measures to adapt a fallback to this font, and warns at every build.
const name = Saira_Stencil({ subsets: ['latin'], weight: '700', variable: '--font-name', adjustFontFallback: false })

export const metadata: Metadata = {
  title: 'Hell Let Logged',
  description: 'Records and analyses your Hell Let Loose matches',
  robots: { index: false },
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${text.variable} ${titles.variable} ${name.variable}`}>
      <body className="flex min-h-dvh flex-col font-sans text-lg/normal tabular-nums antialiased max-lg:has-[nav]:pb-18">
        <SessionGate>{children}</SessionGate>
        <footer className="px-6 py-4 text-center text-sm text-muted-foreground">
          An unofficial app, not affiliated with the makers of Hell Let Loose.
        </footer>
      </body>
    </html>
  )
}
