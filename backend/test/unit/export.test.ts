import { FIELDS } from '@hell-let-logged/shared'
import ExcelJS from 'exceljs'
import { expect, test } from 'vitest'
import { LISTS } from '../../../shared/test/lists'
import { match } from '../../../shared/test/match'
import { readWorkbook } from '../../src/workbook/read'
import { writeWorkbook } from '../../src/workbook/write'

const MATCHES = [
  match({ match: 8 }),
  match({
    match: 9, date: '2026-10-05', level: 90, accuracy: 0.0859, kdRatio: 7.13, longestLife: 3442, averageLife: 600, deaths: 0, nemesis: 'Pellworm',
    server: 'Iron Orchard #1', killScore: 1, attackScore: 2, defenceScore: 3, supportScore: 1200, note: 'By a tank:\nTwice',
  }),
]

test('an exported file can be imported again, with nothing lost', async () => {
  const { matches, refused, corrected } = await readWorkbook(await writeWorkbook(MATCHES, LISTS.role), LISTS)
  expect(matches).toEqual(MATCHES)
  expect([...refused, ...corrected]).toEqual([])
})

test('the columns are the workbook\'s, in its order and formats', async () => {
  const file = new ExcelJS.Workbook()
  await file.xlsx.load(await writeWorkbook(MATCHES, LISTS.role) as unknown as ExcelJS.Buffer)
  const [sheet] = file.worksheets
  // With a table and a note in one sheet, ExcelJS writes a file that Excel calls damaged.
  expect(sheet?.getTables()).toEqual([])
  const cells = (row: number) => Object.fromEntries(FIELDS.map(({ id }, index) => [id, sheet?.getRow(row).getCell(index + 1)]))
  expect(Object.values(cells(1)).map(cell => cell?.value)).toEqual(FIELDS.map(({ header }) => header))

  const { date, averageLife, accuracy, matchTime, totalScore, category, won, lost, efficiency } = cells(3)
  expect(date?.value).toEqual(new Date('2026-10-05T00:00:00Z'))
  expect([averageLife, accuracy, matchTime].map(cell => cell?.numFmt)).toEqual(['h:mm:ss', '0.00%', 'h:mm:ss'])
  expect([matchTime, totalScore, category, won].map(cell => cell?.value)).toEqual([new Date(Date.UTC(1899, 11, 30, 0, 10)), 1206, 'Infantry', 1])
  expect([lost, efficiency].map(cell => cell?.value)).toEqual([null, null])
})
