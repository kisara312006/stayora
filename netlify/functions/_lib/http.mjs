// An error that carries the HTTP status and a message that is safe to show people.
export class HttpError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

export function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  })
}

// Reads a small JSON body. Anything large or malformed is refused.
export async function readJson(request, maxLength = 4000) {
  const text = await request.text()
  if (text.length > maxLength) throw new HttpError(413, 'The request was too large.')
  try {
    const data = JSON.parse(text || '{}')
    if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('bad')
    return data
  } catch {
    throw new HttpError(400, 'The request was not valid.')
  }
}

export function bearerToken(request) {
  const match = (request.headers.get('authorization') || '').match(/^Bearer (.+)$/i)
  return match ? match[1] : null
}