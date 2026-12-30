import { MAX_WORKBOOK_BYTES, WORKBOOK_TYPE, type ImportReport } from '@hell-let-logged/shared'
import { useState } from 'react'
import { api } from '@/lib/auth'
import { markExported } from '@/lib/exported'
import { messageOf } from '@/lib/utils'
import { useSession } from './session'

export interface Workbook {
  id: string
  file: Blob
  /** What an import would add, or has added. */
  report: ImportReport
  imported: boolean
}

/** The workbook being imported, if there is one. */
export function useWorkbook(onImported: () => void) {
  const { profile } = useSession()
  const [workbook, setWorkbook] = useState<Workbook>()
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function run(doing: string, action: () => Promise<void>) {
    setBusy(doing)
    setError(null)
    try {
      await action()
    } catch (error) {
      setError(messageOf(error))
    }
    setBusy(null)
  }

  const open = (chosen: File) => run('Reading the workbook…', async () => {
    setWorkbook(undefined)
    if (chosen.size > MAX_WORKBOOK_BYTES) {
      throw new Error(`The file is larger than ${MAX_WORKBOOK_BYTES / 1e6} MB, the most that can be sent. Copy the newest matches into a smaller one.`)
    }
    // Not every system knows the type of an Excel file.
    const file = new Blob([chosen], { type: WORKBOOK_TYPE })
    setWorkbook({ id: crypto.randomUUID(), file, report: await api('POST', '/import/preview', file), imported: false })
  })

  const save = (opened: Workbook, answers: URLSearchParams) => run('Saving…', async () => {
    const report = await api<ImportReport>('POST', `/import?${answers}`, opened.file)
    markExported(profile.id, report.lastMatch)
    setWorkbook({ ...opened, report, imported: true })
    onImported()
  })

  function close() {
    setWorkbook(undefined)
    setError(null)
  }

  return { workbook, busy, error, open, save, close }
}
