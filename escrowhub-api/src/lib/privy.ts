import { PrivyClient } from '@privy-io/server-auth'

if (!process.env.PRIVY_APP_ID || !process.env.PRIVY_APP_SECRET) {
  throw new Error('PRIVY_APP_ID and PRIVY_APP_SECRET must be set in .env')
}

export const privy = new PrivyClient(
  process.env.PRIVY_APP_ID,
  process.env.PRIVY_APP_SECRET,
)
