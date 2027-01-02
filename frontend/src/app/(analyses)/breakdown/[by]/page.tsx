import { Ranking } from '@/components/ranking'
import { BREAKDOWNS, type Breakdown } from '@/lib/analysis'

export const dynamicParams = false
export const generateStaticParams = () => Object.keys(BREAKDOWNS).map(by => ({ by }))

export default async function BreakdownPage({ params }: PageProps<'/breakdown/[by]'>) {
  const { by } = await params
  return <Ranking of={by as Breakdown} />
}
