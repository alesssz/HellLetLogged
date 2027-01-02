import { entryOf, STORED_FIELDS, type ImportNote, type ImportReport, type Lists, type Match, type RoleLevel } from '@hell-let-logged/shared'
import ExcelJS, { type Cell, type Row, type Workbook, type Worksheet } from 'exceljs'
import { AppError } from '../errors'
import type { History } from '../history'
import { dateOf, readCell, SHEET, TABLE, valueOf } from './cells'

export interface WorkbookContents extends History {
  refused: ImportNote[]
  unlisted: ImportReport['unlisted']
  corrected: (ImportNote & { match: number })[]
}

function unreadable(message: string): AppError {
  return new AppError(400, 'invalid', message)
}

async function open(file: Buffer): Promise<Workbook> {
  const workbook = new ExcelJS.Workbook()
  try {
    // ExcelJS declares a Buffer of its own, from before Node's had a type parameter.
    await workbook.xlsx.load(file as unknown as ExcelJS.Buffer, {
      ignoreNodes: ['dataValidations', 'conditionalFormatting', 'drawing', 'picture', 'extLst'],
    })
  } catch {
    throw unreadable('This is not an Excel workbook (.xlsx)')
  }
  return workbook
}

function findTable(workbook: Workbook): { sheet: Worksheet, header: Row, rows: Row[] } {
  for (const sheet of workbook.worksheets) {
    // The range of a table that was read from a file is missing from ExcelJS's types.
    const table = sheet.getTable(TABLE) as unknown as { table: { tableRef: string } } | undefined
    if (!table) continue
    const [, first, last] = /^[A-Z]+(\d+):[A-Z]+(\d+)$/.exec(table.table.tableRef) ?? []
    const top = Number(first)
    return { sheet, header: sheet.getRow(top), rows: sheet.getRows(top + 1, Number(last) - top) ?? [] }
  }
  const exported = workbook.getWorksheet(SHEET)
  if (exported) return { sheet: exported, header: exported.getRow(1), rows: exported.getRows(2, exported.rowCount - 1) ?? [] }
  throw unreadable(`The workbook has no table named ${TABLE}`)
}

function columnsOf(header: Row): Map<string, number> {
  const columns = new Map<string, number>()
  header.eachCell((cell, column) => columns.set(cell.text.trim(), column))
  const missing = STORED_FIELDS.filter(field => !columns.has(field.header))
  if (missing.length) throw unreadable(`The table ${TABLE} lacks: ${missing.map(field => field.header).join(', ')}`)
  return columns
}

/** The comments of a row, without the name of their author, which Excel puts first. */
function noteOf(row: Row): string | null {
  const notes: string[] = []
  row.eachCell(({ note }: Cell) => {
    if (!note) return
    const text = typeof note === 'string' ? note : note.texts?.map(part => part.text).join('') ?? ''
    notes.push(text.replace(/^[^\n]{1,60}:\r?\n/, '').trim())
  })
  return notes.join('\n\n') || null
}

function readMatches(workbook: Workbook, lists: Lists): Pick<WorkbookContents, 'matches' | 'refused' | 'unlisted' | 'corrected'> {
  const { header, rows } = findTable(workbook)
  const columns = columnsOf(header)
  const matches = new Map<number, Match>()
  const refused: ImportNote[] = []
  const unlisted: WorkbookContents['unlisted'] = []
  const corrected: WorkbookContents['corrected'] = []
  for (const row of rows) {
    if (!row.hasValues) continue
    const cell = (name: string) => row.getCell(columns.get(name) ?? 0)
    const number = valueOf(cell('Match'))
    const where = typeof number === 'number' ? `Match ${number}` : `Row ${row.number}`
    try {
      const corrections: string[] = []
      const missing: string[] = []
      const match = Object.fromEntries(STORED_FIELDS.map((field) => {
        const reading = readCell(field, cell(field.header), lists)
        if (reading.unlisted) {
          const { list, name } = reading.unlisted
          const known = unlisted.find(entry => entry.list === list && entry.name === name)
          if (known) known.matches++
          else unlisted.push({ list, name, matches: 1 })
          missing.push(`${field.header}: “${name}” is not in the list`)
        }
        if (reading.corrected) corrections.push(`${field.header} was “${reading.corrected}”, now “${reading.value}”`)
        return [field.id, reading.value]
      })) as Omit<Match, 'note'>
      // No match is without a life: the workbook has zeros where they were not recorded.
      if (match.longestLife === 0) {
        Object.assign(match, { longestLife: null, shortestLife: null, averageLife: null })
        corrections.push('The lives were “0:00:00”, now empty')
      }
      if (missing.length) throw new Error(missing.join('. '))
      if (matches.has(match.match)) throw new Error('It appears more than once: only the first is used')
      matches.set(match.match, { ...match, note: noteOf(row) })
      corrected.push(...corrections.map(message => ({ match: match.match, where, message })))
    } catch (error) {
      refused.push({ where, message: (error as Error).message })
    }
  }
  return { matches: [...matches.values()], refused, unlisted, corrected }
}

function readRoleLevels(sheet: Worksheet | undefined, roles: Lists['role']): RoleLevel[] {
  const levels: RoleLevel[] = []
  sheet?.eachRow((row) => {
    const role = entryOf(roles, row.getCell(1).text)?.name
    const level = valueOf(row.getCell(2))
    if (role && typeof level === 'number') levels.push({ role, level, reachedOn: dateOf(valueOf(row.getCell(3))) })
  })
  return levels
}

/** The tags are typed in the first column, below a header of two rows. */
function readClanTags(sheet: Worksheet | undefined): string[] {
  const tags = new Set<string>()
  sheet?.eachRow((row, number) => {
    const tag = valueOf(row.getCell(1))
    if (number > 2 && typeof tag === 'string' && tag.trim()) tags.add(tag.trim())
  })
  return [...tags]
}

function valueBeside(sheet: Worksheet | undefined, label: string) {
  let found = null as ReturnType<typeof valueOf>
  sheet?.eachRow(row => row.eachCell((cell, column) => {
    if (cell.value === label) found = valueOf(row.getCell(column + 1))
  }))
  return found
}

export async function readWorkbook(file: Buffer, lists: Lists): Promise<WorkbookContents> {
  const workbook = await open(file)
  const activity = workbook.getWorksheet('Activity Overview')
  const hours = valueBeside(activity, 'Played hours')
  const contents = readMatches(workbook, lists)
  return {
    ...contents,
    roleLevels: readRoleLevels(workbook.getWorksheet('Roles Ach'), lists.role),
    clanTags: readClanTags(workbook.getWorksheet('Victim-Nemesis Analysis')),
    startedOn: dateOf(valueBeside(activity, 'Starting date')),
    hoursPlayed: typeof hours === 'number' ? hours : null,
    // The workbook counts them up to its last match.
    hoursOn: contents.matches.toSorted((a, b) => b.match - a.match)[0]?.date ?? null,
  }
}
