import ExcelJS from 'exceljs'
import { FIELDS, type FieldDefinition } from '@hell-let-logged/shared'

type Header = typeof FIELDS[number]['header']
export type Row = Partial<Record<Header, ExcelJS.CellValue>> & { comment?: string }

export const lasting = (seconds: number) => new Date(Date.UTC(1899, 11, 30) + seconds * 1000)

const ROW: Row = {
  'Map': 'Kursk Day', 'Type': 'Warfare', 'Level': 90, 'Party': 'USA', 'Role': 'Medic', 'Result': '3-2',
  'Infantry Kills': 10, 'Deaths': 5, 'Nemesis': 'Pellworm', 'Nem_kill': 2, 'Accuracy': 0.0859, 'K/D ratio': 2,
  'Longest Life': lasting(3442), 'Shots Fired': 200, 'Shots Hit': 20,
}

export const day = (date: string) => new Date(`${date}T00:00:00Z`)

/** An invented workbook with the parts the import reads, laid out as in the player's. */
export async function workbook(rows: Row[], { beside = false, without = '' }: { beside?: boolean, without?: Header | '' } = {}): Promise<Buffer<ArrayBuffer>> {
  const file = new ExcelJS.Workbook()
  const database = file.addWorksheet('HLL Database')
  const fields: readonly FieldDefinition[] = FIELDS.filter(({ header }) => header !== without)
  const cells = rows.map((row, index): Row => ({ Match: index + 1, Date: day('2026-01-01'), ...ROW, ...row }))
  database.addTable({
    name: 'Database', ref: 'A3', columns: fields.map(({ header }) => ({ name: header })),
    rows: cells.map(row => fields.map(({ header }) => row[header as Header] ?? null)),
  })
  rows.forEach(({ comment }, index) => {
    const deaths = fields.findIndex(({ header }) => header === 'Deaths') + 1
    if (comment) database.getCell(index + 4, deaths).note = { texts: [{ text: 'Someone:\n' }, { text: comment }] }
  })
  if (beside) {
    file.addWorksheet('Roles Ach').addRows([
      ['HELL LET LOOSE'], [], ['Roles', 'Level', 'Ach_Date'],
      ['Anti Tank', 10, day('2021-01-11')], ['Medic', 6, null], [], ['Total Achievement', 0.8],
    ])
    file.addWorksheet('Activity Overview').addRows([
      ['', 'Starting date', day('2020-04-19')], ['', 'Played hours', 1180.5],
    ])
    file.addWorksheet('Victim-Nemesis Analysis').addRows([['CLAN', 'NEMESIS'], ['CLAN', 'Matches'], ['[OWL]', 3], ['MOSS|', 1], []])
  }
  return Buffer.from(await file.xlsx.writeBuffer())
}
