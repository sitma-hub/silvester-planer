import type { H3Event } from 'h3'

const mutating = new Set(['POST', 'PUT', 'PATCH', 'DELETE'])

function loopback(hostname: string) {
  return hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '[::1]' || hostname === '::1'
}

export function assertSameOrigin(event: H3Event) {
  if (!mutating.has(event.method)) return

  const origin = getRequestHeader(event, 'origin')
  const appUrl = useRuntimeConfig().public.appUrl
  if (!origin || !appUrl) {
    throw createError({ statusCode: 403, statusMessage: 'Origin abgelehnt' })
  }

  let expected: URL
  let actual: URL
  try {
    expected = new URL(appUrl)
    actual = new URL(origin)
  }
  catch {
    throw createError({ statusCode: 403, statusMessage: 'Origin abgelehnt' })
  }

  const samePort = expected.port === actual.port
  const sameProtocol = expected.protocol === actual.protocol
  const sameHost = expected.hostname === actual.hostname
    || (loopback(expected.hostname) && loopback(actual.hostname))

  if (!sameProtocol || !samePort || !sameHost) {
    throw createError({ statusCode: 403, statusMessage: 'Origin abgelehnt' })
  }
}
