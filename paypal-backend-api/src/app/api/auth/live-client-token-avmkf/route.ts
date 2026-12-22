export const runtime = 'edge'

import { corsJson, corsOptions } from '@/lib/cors'
import { getLiveBrowserSafeClientToken } from '@/lib/paypal-client'
import { getLiveCredentials } from '@/lib/credentials'

export function OPTIONS() {
  return corsOptions()
}

export async function GET() {
  try {
    const { clientId, clientSecret } = getLiveCredentials()
    if (!clientId || !clientSecret) {
      return corsJson({ error: 'Live PayPal credentials are not configured' }, 503)
    }
    const { jsonResponse, httpStatusCode } = await getLiveBrowserSafeClientToken(clientId, clientSecret)
    return corsJson(jsonResponse, httpStatusCode)
  } catch {
    return corsJson({ error: 'Failed to create live client token' }, 500)
  }
}
