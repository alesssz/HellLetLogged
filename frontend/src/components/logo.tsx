import Image from 'next/image'
import shield from '@/app/icon.svg'

export function Logo() {
  return (
    <span className="flex items-center gap-2.5 font-logo text-lg/none font-bold tracking-wide whitespace-nowrap sm:text-2xl/none">
      <Image src={shield} alt="" className="size-8 sm:size-9" />
      <span>
        HELL LET
        {' '}
        <span className="text-primary">LOGGED</span>
      </span>
    </span>
  )
}
