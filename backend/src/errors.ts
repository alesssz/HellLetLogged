import type { ApiErrorCode } from '@hell-let-logged/shared'

/** An error the user can understand: its message is sent to them. */
export class AppError extends Error {
  constructor(readonly status: number, readonly code: ApiErrorCode, message: string) {
    super(message)
  }
}
