import { buildApp } from './app.js'
import { loadConfig } from './config.js'
import { connectDb } from './db.js'

const config = loadConfig()
const db = await connectDb(config)
const app = await buildApp({ config, db, logger: { level: config.production ? 'info' : 'debug' } })

const stop = async () => {
  await app.close()
  await db.client.close()
  process.exit(0)
}
process.on('SIGTERM', stop)
process.on('SIGINT', stop)

await app.listen({ port: config.port, host: config.host })
