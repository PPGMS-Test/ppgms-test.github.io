export const runtime = 'edge'

import { corsJson, corsOptions } from '@/lib/cors'
import { getLiveCredentials } from '@/lib/credentials'

const base = 'https://api-m.paypal.com'
const marker = 'live-acdc-3ds-test'
const amount = { currency_code: 'HKD', value: '0.01' }
const testPage = 'https://ppgms-test.github.io/__1__-jsv5-test/ACDC/ACDC-3ds-live.html'

interface LiveAcdcRequest {
  action?: unknown
  orderId?: unknown
}

interface OrderResponse {
  id?: string
  name?: string
  status?: string
  intent?: string
  purchase_units?: {
    custom_id?: string
    amount?: { currency_code?: string; value?: string }
    payments?: { captures?: { id?: string; status?: string }[] }
  }[]
  payment_source?: { card?: { authentication_result?: unknown } }
}

export function OPTIONS() {
  return corsOptions()
}

export async function POST(req: Request) {
  const { clientId, clientSecret, testPasscode: passcode } = getLiveCredentials()
  if (!clientId || !clientSecret || !passcode) {
    return corsJson({ error: 'Live ACDC test is not configured' }, 503)
  }
  if (req.headers.get('Authorization') !== `Bearer ${passcode}`) {
    return corsJson({ error: 'Invalid test passcode' }, 401)
  }

  try {
    const input = await req.json() as LiveAcdcRequest | null
    if (!input || typeof input !== 'object') {
      return corsJson({ error: 'Invalid request body' }, 400)
    }
    const { action, orderId } = input
    if (action === 'config') {
      return corsJson({ clientId, amount })
    }
    if (action !== 'create' && (action !== 'capture' || typeof orderId !== 'string' || !/^[A-Z0-9]{17}$/.test(orderId))) {
      return corsJson({ error: 'Invalid action or order ID' }, 400)
    }

    const authResponse = await fetch(`${base}/v1/oauth2/token`, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${btoa(`${clientId}:${clientSecret}`)}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: 'grant_type=client_credentials',
    })
    const auth = await authResponse.json() as { access_token?: string }
    if (!authResponse.ok || !auth.access_token) {
      return corsJson({ error: 'Live PayPal authentication failed' }, 502)
    }

    const headers = {
      Authorization: `Bearer ${auth.access_token}`,
      'Content-Type': 'application/json',
      Prefer: 'return=representation',
    }
    if (action === 'create') {
      const response = await fetch(`${base}/v2/checkout/orders`, {
        method: 'POST',
        headers: { ...headers, 'PayPal-Request-Id': crypto.randomUUID() },
        body: JSON.stringify({
          intent: 'CAPTURE',
          purchase_units: [{ custom_id: marker, description: 'Live ACDC 3DS test', amount }],
          payment_source: {
            card: {
              attributes: { verification: { method: 'SCA_ALWAYS' } },
              experience_context: {
                shipping_preference: 'NO_SHIPPING',
                return_url: testPage,
                cancel_url: testPage,
              },
            },
          },
        }),
      })
      const data = await response.json() as OrderResponse
      return corsJson(response.ok ? { id: data.id } : { error: data.name || 'Create failed' }, response.status, response.headers.get('paypal-debug-id') ?? undefined)
    }

    const orderResponse = await fetch(`${base}/v2/checkout/orders/${orderId}`, { headers })
    const order = await orderResponse.json() as OrderResponse
    const unit = order.purchase_units?.[0]
    if (!orderResponse.ok || order.intent !== 'CAPTURE' || order.purchase_units?.length !== 1 ||
        unit?.custom_id !== marker || unit?.amount?.currency_code !== amount.currency_code ||
        unit?.amount?.value !== amount.value || !order.payment_source?.card) {
      return corsJson({ error: 'Order is not a Live ACDC test order' }, 400)
    }

    const response = await fetch(`${base}/v2/checkout/orders/${orderId}/capture`, {
      method: 'POST',
      headers: { ...headers, 'PayPal-Request-Id': `live-acdc-${orderId}` },
    })
    const data = await response.json() as OrderResponse
    if (!response.ok) {
      return corsJson({ error: data.name || 'Capture failed' }, response.status, response.headers.get('paypal-debug-id') ?? undefined)
    }
    const capture = data.purchase_units?.[0]?.payments?.captures?.[0]
    return corsJson({ id: data.id, status: data.status, captureId: capture?.id, captureStatus: capture?.status,
      authenticationResult: order.payment_source.card.authentication_result }, response.status)
  } catch {
    return corsJson({ error: 'Live ACDC request failed' }, 500)
  }
}
