import { z } from 'zod'
import { STORED_FIELDS, type Match, type StoredField } from './fields'
import type { ListName, Lists } from './lists'

/** The largest number Postgres keeps in the columns. */
const wholeNumber = z.int32().min(0)

function valueSchema(field: StoredField, lists: Lists): [schema: z.ZodType, message: string] {
  switch (field.type) {
    case 'choice': return [z.enum(lists[field.id satisfies ListName].map(({ name }) => name)), 'Choose from the list']
    case 'date': return [z.iso.date(), 'Enter a date']
    case 'result': return [z.string().regex(/^[0-5]-[0-5]$/), 'Write it like 3-2, your score first']
    case 'text': return [z.string().trim().min(1).max(200), 'Use at most 200 characters']
    case 'percent': return [z.number().min(0).max(1), 'Enter a percentage, from 0 to 100']
    case 'ratio': return [z.number().min(0).max(99_999), 'Enter a number, zero or more']
    default: return [wholeNumber, 'Enter a whole number, zero or more']
  }
}

/** What makes a match impossible to save, wherever it comes from. */
export const matchSchema = (lists: Lists) => z.strictObject({
  ...Object.fromEntries(STORED_FIELDS.map((field) => {
    const [schema, message] = valueSchema(field, lists)
    // One message for each field, whichever of its limits is passed.
    const value = z.unknown().transform((input, context) => {
      if (input === null || input === undefined) {
        if (field.required) context.addIssue('Needed')
        return null
      }
      const { success, data } = schema.safeParse(input)
      if (!success) context.addIssue(message)
      return data
    })
    return [field.id, value]
  })),
  note: z.string().trim().min(1).max(5000, 'Use at most 5000 characters').nullable(),
}) as unknown as z.ZodType<Match>
