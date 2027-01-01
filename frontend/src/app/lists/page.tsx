'use client'

import { KINDS, LIST_NAMES, type ListEntry, type ListName, type Lists } from '@hell-let-logged/shared'
import { Tabs } from 'radix-ui'
import { useState, type FormEvent, type ReactNode } from 'react'
import { Landscape } from '@/components/landscape'
import { Message } from '@/components/message'
import { PageTitle } from '@/components/page-title'
import { ROW, Rows, RowText } from '@/components/rows'
import { useSession } from '@/components/session'
import { PANEL_LINE, PANEL_NAME, SidePanel } from '@/components/side-panel'
import { Button } from '@/components/ui/button'
import { Select } from '@/components/ui/select'
import { TextField } from '@/components/ui/text-field'
import { api } from '@/lib/auth'
import { cn, messageOf } from '@/lib/utils'

const TEXTS: Record<ListName, { title: string, kind: string, about: string }> = {
  map: { title: 'Maps', kind: 'Landscape', about: 'One for each time of day, last in the name: Day, Night, Dusk or Dawn.' },
  type: { title: 'Types', kind: 'Mode', about: 'The mode is what a screenshot shows.' },
  party: { title: 'Parties', kind: 'Side', about: 'The side is what a screenshot shows.' },
  role: { title: 'Roles', kind: 'Category', about: 'The category groups the roles in the filters and in the export.' },
}

export default function ListsPage() {
  const { profile, lists } = useSession()
  const [list, setList] = useState<ListName>('map')
  const { title, about } = TEXTS[list]
  return (
    <Tabs.Root value={list} onValueChange={name => setList(name as ListName)} orientation="vertical">
      <SidePanel
        title={<PageTitle title={`List of ${title.toLowerCase()}`}>{`${about} ${profile.isAdmin ? 'Changes reach every player.' : 'Only the administrator can change them.'}`}</PageTitle>}
        label="Lists"
        panel={(
          <Tabs.List aria-label="Lists" className="flex divide-border max-lg:gap-1 lg:flex-col lg:divide-y">
            {LIST_NAMES.map(list => (
              <Tabs.Trigger key={list} value={list} className={cn(PANEL_LINE, 'justify-center max-lg:flex-1 data-[state=active]:bg-raised data-[state=active]:text-primary')}>
                <span className={PANEL_NAME}>{TEXTS[list].title}</span>
                <span className="ml-auto text-base text-muted-foreground max-lg:hidden">{lists[list].length}</span>
              </Tabs.Trigger>
            ))}
          </Tabs.List>
        )}
      >
        <Tabs.Content key={list} value={list} className="flex flex-col gap-5.5"><List list={list} /></Tabs.Content>
      </SidePanel>
    </Tabs.Root>
  )
}

function List({ list }: { list: ListName }) {
  const { profile, lists, update } = useSession()
  const [editing, setEditing] = useState<string>()
  const path = `/lists/${list}`

  async function change(...request: Parameters<typeof api>) {
    await api(...request)
    update({ lists: await api<Lists>('GET', '/lists') })
    setEditing(undefined)
  }

  return (
    <>
      {profile.isAdmin && <EntryForm list={list} saveLabel="Add" onSave={entry => change('POST', path, entry)} />}
      <Rows>
        {lists[list].map((entry) => {
          const { name, kind, hidden } = entry
          const entryPath = `${path}/${encodeURIComponent(name)}`
          return (
            <li key={name} className={cn(ROW, list !== 'map' && 'pl-5')}>
              {name === editing
                ? (
                    <EntryForm list={list} entry={entry} saveLabel="Save" onSave={changes => change('PATCH', entryPath, changes)}>
                      {act => (
                        <>
                          <Button variant="secondary" onClick={() => act(() => change('PATCH', entryPath, { hidden: !hidden }))}>{hidden ? 'Show' : 'Hide'}</Button>
                          <Button variant="secondary" onClick={() => act(() => change('DELETE', entryPath))}>Delete</Button>
                          <Button variant="secondary" onClick={() => setEditing(undefined)}>Cancel</Button>
                        </>
                      )}
                    </EntryForm>
                  )
                : (
                    <>
                      {list === 'map' && <Landscape map={name} loading="lazy" className={cn('size-14 rounded-[10px] sm:size-15', hidden && 'opacity-50')} />}
                      <RowText title={name}><span className="inline-block first-letter:uppercase">{hidden ? `${kind}, hidden` : kind}</span></RowText>
                      {profile.isAdmin && <Button variant="secondary" aria-label={`Edit ${name}`} onClick={() => setEditing(name)}>Edit</Button>}
                    </>
                  )}
            </li>
          )
        })}
      </Rows>
    </>
  )
}

/** The name and the kind of an entry, new or already there, and whatever else can be done with it. */
function EntryForm({ list, entry, saveLabel, onSave, children }: {
  list: ListName
  entry?: ListEntry
  saveLabel: string
  onSave: (entry: Pick<ListEntry, 'name' | 'kind'>) => Promise<void>
  children?: (act: (action: () => Promise<void>) => void) => ReactNode
}) {
  const [name, setName] = useState(entry?.name ?? '')
  const [kind, setKind] = useState(entry?.kind ?? '')
  const [error, setError] = useState<string | null>(null)
  const id = entry ? 'edited' : 'new'

  function act(action: () => Promise<void>) {
    setError(null)
    action().catch((error: unknown) => setError(messageOf(error)))
  }

  function save(event: FormEvent) {
    event.preventDefault()
    act(async () => {
      await onSave({ name, kind })
      setName('')
    })
  }

  return (
    <form onSubmit={save} aria-label={entry ? `Edit ${entry.name}` : 'Add'} className="flex flex-1 flex-col gap-3">
      <div className="flex flex-wrap items-end gap-3">
        <div className="grid flex-1 basis-80 grid-cols-2 gap-3">
          <TextField id={`${id}-name`} label="Name" value={name} maxLength={60} required autoComplete="off" onChange={event => setName(event.target.value)} />
          <Select id={`${id}-kind`} label={TEXTS[list].kind} empty="Choose" options={KINDS[list]} value={kind} onChoose={setKind} />
        </div>
        <Button type="submit">{saveLabel}</Button>
        {children?.(act)}
      </div>
      {entry && name.trim() !== entry.name && <p className="text-base text-muted-foreground">The new name also reaches the matches already recorded, of every player.</p>}
      <Message error={error} />
    </form>
  )
}
