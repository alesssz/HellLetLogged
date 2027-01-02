import type { AddressInfo } from 'node:net'
import type { Express } from 'express'

/** Starts the API on a free port, and returns how to call it. */
export async function start(app: Express) {
  const server = app.listen(0, '127.0.0.1')
  await new Promise(resolve => server.once('listening', resolve))
  const { port } = server.address() as AddressInfo
  return {
    async call(method: string, path: string, options: { token?: string, body?: unknown, raw?: string | Buffer<ArrayBuffer>, type?: string, headers?: Record<string, string> } = {}) {
      const response = await fetch(`http://127.0.0.1:${port}/api${path}`, {
        method,
        headers: {
          ...options.headers,
          ...options.token && { authorization: `Bearer ${options.token}` },
          ...(options.body !== undefined || options.raw !== undefined) && { 'content-type': options.type ?? 'application/json' },
        },
        body: options.raw ?? (options.body === undefined ? undefined : JSON.stringify(options.body)),
      })
      const text = await response.text()
      return { status: response.status, body: text ? JSON.parse(text) as unknown : undefined }
    },
    close: () => new Promise(resolve => server.close(resolve)),
  }
}
