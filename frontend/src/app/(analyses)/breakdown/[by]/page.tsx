import { notFound } from 'next/navigation'
import { Ranking } from '@/components/ranking'
import { BREAKDOWNS, type Breakdown } from '@/lib/analysis'

export const generateStaticParams = () => Object.keys(BREAKDOWNS).map(by => ({ by }))

export default async function BreakdownPage({ params }: PageProps<'/breakdown/[by]'>) {
  const { by } = await params
  if (!Object.hasOwn(BREAKDOWNS, by)) notFound()
  return <Ranking of={by as Breakdown} />
}
