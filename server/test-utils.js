import { Readable } from 'node:stream'

/** Calls the API handler like the HTTP server would. Synthetic data only. */
export function call(api, method, url, body, headers = {}, ip = '127.0.0.1') {
  const req = Readable.from(body ? [Buffer.from(JSON.stringify(body))] : [])
  Object.assign(req, { method, url, headers, socket: { remoteAddress: ip } })
  return new Promise((resolve) => {
    const res = {
      statusCode: 200,
      setHeader() {},
      end(payload) {
        resolve({ status: this.statusCode, body: JSON.parse(payload) })
      },
    }
    api(req, res)
  })
}

export const bearer = (token) => ({ authorization: `Bearer ${token}` })
