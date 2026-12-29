import type { ReactNode } from 'react'

interface Answer {
  title: string
  reason: string
  checked: boolean
  onChoose: () => void
}

/** Something only the player can tell, with its answers side by side. */
export function Question({ name, title, answers, children }: { name: string, title: string, answers: Answer[], children: ReactNode }) {
  return (
    <fieldset className="flex flex-col gap-5">
      <legend className="mb-3 font-display text-4xl/none font-extrabold text-balance sm:text-5xl/none">{title}</legend>
      {children}
      <div className="grid gap-3.5 sm:grid-cols-2">
        {answers.map(({ title, reason, checked, onChoose }) => (
          <label key={title} className="relative rounded-2xl border-2 border-border bg-card p-5 hover:border-input has-checked:border-primary has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary">
            <input type="radio" name={name} className="absolute inset-0 cursor-pointer opacity-0" checked={checked} onChange={onChoose} />
            <span className="mb-1.5 block font-display text-4xl/none font-extrabold">{title}</span>
            <span className="text-muted-foreground">{reason}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
