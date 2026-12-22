import { getOptionalRequestContext } from '@cloudflare/next-on-pages'
import {
  SANDBOX_CLIENT_ID,
  SANDBOX_CLIENT_SECRET,
  FASTLANE_DOMAIN,
} from './config'

export const getSandboxCredentials = () => ({
  clientId: SANDBOX_CLIENT_ID,
  clientSecret: SANDBOX_CLIENT_SECRET,
  domains: FASTLANE_DOMAIN,
})

declare global {
  interface CloudflareEnv {
    PAYPAL_LIVE_CLIENT_ID?: string
    PAYPAL_LIVE_CLIENT_SECRET?: string
    LIVE_ACDC_TEST_PASSCODE?: string
  }
}

export function getLiveCredentials() {
  const env = getOptionalRequestContext()?.env ?? process.env
  return {
    clientId: env.PAYPAL_LIVE_CLIENT_ID,
    clientSecret: env.PAYPAL_LIVE_CLIENT_SECRET,
    testPasscode: env.LIVE_ACDC_TEST_PASSCODE,
  }
}
