import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import authRouter from './routes/auth.js'
import walletRouter from './routes/wallet.js'
import escrowRouter from './routes/escrow.js'
import signerRouter from './routes/signer.js'
import { globalLimiter, authLimiter } from './middleware/rateLimiter.js'

const app = express()
const PORT = parseInt(process.env.PORT ?? '3001', 10)

// ─── Middleware ───────────────────────────────────────────────────────────────
app.use(cors({
  origin: process.env.FRONTEND_URL ?? 'http://localhost:5175',
  credentials: true,
}))
app.use(express.json())
app.use(globalLimiter)

// ─── Request logger ───────────────────────────────────────────────────────────
app.use((req, _res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`)
  next()
})

// ─── Routes ───────────────────────────────────────────────────────────────────
app.use('/api/auth', authLimiter, authRouter)
app.use('/api/wallet', walletRouter)
app.use('/api/escrow', escrowRouter)
app.use('/api/signer', signerRouter)

// ─── Health check ─────────────────────────────────────────────────────────────
app.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'escrowhub-api',
    network: process.env.STARKNET_NETWORK ?? 'sepolia',
    timestamp: new Date().toISOString(),
  })
})

// ─── 404 ─────────────────────────────────────────────────────────────────────
app.use((_req, res) => {
  res.status(404).json({ error: 'Not found' })
})

// ─── Export & Start ─────────────────────────────────────────────────────────
export default app

// Only call app.listen in local development
if (process.env.NODE_ENV !== 'production' && !process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`
    ╔════════════════════════════════════╗
    ║     EscrowHub API — running        ║
    ║     http://localhost:${PORT}          ║
    ╚════════════════════════════════════╝

    Routes:
      GET  /health
      POST /api/auth/verify
      GET  /api/auth/me
      POST /api/wallet/starknet
      POST /api/wallet/deploy
      GET  /api/wallet/balance?address=&token=
      GET  /api/escrow/:id
      POST /api/escrow/create
      POST /api/escrow/release
      POST /api/escrow/dispute
      POST /api/signer/relay
      GET  /api/signer/status

    Network : ${process.env.STARKNET_NETWORK ?? 'sepolia'}
    Paymaster: ${process.env.PAYMASTER_URL}
    `)
  })
}
