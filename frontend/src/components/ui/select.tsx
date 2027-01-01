'use client'

import { Select as SelectPrimitive } from 'radix-ui'
import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'
import { Labelled, type Labelling } from './labelled'

/** A button that opens something to choose from, and what it opens. */
export const TRIGGER = 'h-11.5 w-full min-w-0 cursor-pointer truncate rounded-[10px] border border-input bg-background bg-[url(/chevron.svg)] bg-position-[right_0.75rem_center] bg-no-repeat pr-9 pl-3 text-left first-letter:uppercase hover:bg-card data-placeholder:text-muted-foreground'
/** One that is part of the text around it. */
export const QUIET = '-mr-3 w-auto border-transparent bg-transparent text-muted-foreground hover:text-foreground'
export const POPUP = 'z-20 rounded-xl bg-raised shadow-2xl shadow-black/60'

/** A choice among `options`; `empty` names the lack of one. A quiet one is part of the text around it. */
export function Select({ id, label, row, options, empty, value, quiet = false, className, onChoose, ...props }: Omit<ComponentProps<'button'>, 'value'> & Labelling & {
  options: readonly string[]
  empty?: string
  value: string
  quiet?: boolean
  onChoose: (option: string) => void
}) {
  return (
    <Labelled id={id} label={label} row={row} hidden={quiet}>
      <SelectPrimitive.Root value={value} onValueChange={onChoose}>
        <SelectPrimitive.Trigger
          id={id}
          className={cn(
            TRIGGER,
            quiet && QUIET,
            className,
          )}
          // The space of a typed name, such as "Foy Night", would also click the button and open the menu.
          onKeyUp={event => event.key === ' ' && event.preventDefault()}
          {...props}
        >
          <SelectPrimitive.Value placeholder={empty} />
        </SelectPrimitive.Trigger>
        <SelectPrimitive.Portal>
          <SelectPrimitive.Content
            position="popper"
            align={quiet ? 'end' : 'start'}
            alignOffset={quiet ? 12 : 0}
            sideOffset={6}
            className={cn(POPUP, 'max-h-[min(24rem,var(--radix-select-content-available-height))] min-w-(--radix-select-trigger-width) overflow-hidden')}
          >
            <SelectPrimitive.Viewport className="p-1.5">
              {options.map(option => (
                <SelectPrimitive.Item
                  key={option}
                  value={option}
                  className="cursor-pointer rounded-lg px-3 py-2 outline-none first-letter:uppercase data-highlighted:bg-border data-[state=checked]:font-semibold data-[state=checked]:text-primary"
                >
                  <SelectPrimitive.ItemText>{option}</SelectPrimitive.ItemText>
                </SelectPrimitive.Item>
              ))}
            </SelectPrimitive.Viewport>
          </SelectPrimitive.Content>
        </SelectPrimitive.Portal>
      </SelectPrimitive.Root>
    </Labelled>
  )
}
