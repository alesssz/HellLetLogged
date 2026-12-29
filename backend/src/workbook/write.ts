import { calculatedOf, FIELDS, type FieldType, type Lists, type Match } from '@hell-let-logged/shared'
import ExcelJS, { type CellValue } from 'exceljs'
import { SHEET } from './cells'

const FORMATS: Partial<Record<FieldType, string>> = {
  count: '#,##0', distance: '#,##0', date: 'dd/mm/yyyy', duration: 'h:mm:ss', percent: '0.00%', ratio: '#,##0.00', result: '@', text: '@',
}

const SECONDS_IN_A_DAY = 86_400

function cellValue(type: FieldType, value: string | number | null): CellValue {
  if (value === null) return null
  if (type === 'date') return new Date(value)
  // Excel keeps a duration as a part of a day.
  return type === 'duration' ? Number(value) / SECONDS_IN_A_DAY : value
}

/**
 * Rows to be pasted into the player's workbook, or imported again. The calculated
 * columns hold values: a formula pasted there would point to this file. They are not
 * a table: ExcelJS writes one with comments in an order that Excel calls damaged.
 */
export async function writeWorkbook(matches: Match[], roles: Lists['role']): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook()
  const sheet = workbook.addWorksheet(SHEET, { views: [{ state: 'frozen', ySplit: 1 }] })
  sheet.addRow(FIELDS.map(({ header }) => header)).font = { bold: true }
  sheet.addRows(matches.map((match) => {
    const values = { ...match, ...calculatedOf(match, roles) }
    return FIELDS.map(({ id, type }) => cellValue(type, values[id]))
  }))
  FIELDS.forEach(({ type }, index) => {
    const column = sheet.getColumn(index + 1)
    column.width = 15
    column.numFmt = FORMATS[type] ?? 'General'
  })
  const deaths = FIELDS.findIndex(({ id }) => id === 'deaths') + 1
  matches.forEach(({ note }, index) => {
    // Excel puts the author on the first line, and the import leaves it out.
    if (note) sheet.getCell(index + 2, deaths).note = `Hell Let Logged:\n${note}`
  })
  return Buffer.from(await workbook.xlsx.writeBuffer())
}
