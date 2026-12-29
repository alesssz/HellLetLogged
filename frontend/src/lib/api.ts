import { WORKBOOK_TYPE, type ApiErrorBody, type ApiErrorCode } from '@hell-let-logged/shared'

export class ApiError extends Error {
  constructor(readonly code: ApiErrorCode, message: string) {
    super(message)
  }
}

export type ApiClient = <Answer = void>(method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE', path: string, body?: unknown) => Promise<Answer>

function isErrorBody(body: unknown): body is ApiErrorBody {
  return typeof body === 'object' && body !== null && 'error' in body
}

export function createApiClient(getToken: () => Promise<string | null>, fetcher: typeof fetch): ApiClient {
  return async <Answer>(method: string, path: string, content?: unknown) => {
    // A file goes as it is, and says what it is by itself.
    const body = content === undefined || content instanceof Blob ? content : new Blob([JSON.stringify(content)], { type: 'application/json' })
    const token = await getToken()
    const response = await fetcher(`/api${path}`, {
      method,
      headers: {
        ...token && { Authorization: `Bearer ${token}` },
        ...body && { 'Content-Type': body.type },
      },
      body,
    }).catch(() => {
      throw new ApiError('unexpected', 'The server cannot be reached. Check the connection and try again')
    })
    if (response.headers.get('Content-Type')?.startsWith(WORKBOOK_TYPE)) return await response.blob() as Answer
    const text = await response.text()
    let answer: unknown
    try {
      answer = text ? JSON.parse(text) : undefined
    } catch {
      throw new ApiError('unexpected', 'The server gave an answer that makes no sense. Try again')
    }
    if (!response.ok) {
      const { code, message } = isErrorBody(answer) ? answer.error : { code: 'unexpected' as const, message: 'Something went wrong. Try again' }
      throw new ApiError(code, message)
    }
    return answer as Answer
  }
}
