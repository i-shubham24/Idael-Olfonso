import { MongoClient } from 'mongodb'

/*
  The database: four collections.

  members         one per email. Plan state is copied from Stripe by the webhook.
                  { email, stripeCustomerId, subscription: { id, status, plan,
                    currentPeriodEnd, cancelAtPeriodEnd }, createdAt, lastLoginAt }
  loginTokens     sign-in links waiting to be used. Only a hash is stored, so a
                  database leak gives no working links. Mongo deletes them after expiry.
  sessions        signed-in browsers. Again only the hash of the cookie value.
  stripeEvents    Stripe event ids already handled, so a retried webhook is ignored.
*/
export async function connectDb(config) {
  const client = new MongoClient(config.mongoUri, { serverSelectionTimeoutMS: 8000 })
  await client.connect()
  const db = client.db(config.mongoDb)
  const col = {
    members: db.collection('members'),
    loginTokens: db.collection('loginTokens'),
    sessions: db.collection('sessions'),
    stripeEvents: db.collection('stripeEvents'),
  }
  await Promise.all([
    col.members.createIndex({ email: 1 }, { unique: true }),
    col.members.createIndex({ stripeCustomerId: 1 }, { unique: true, sparse: true }),
    col.loginTokens.createIndex({ hash: 1 }, { unique: true }),
    col.loginTokens.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    col.sessions.createIndex({ hash: 1 }, { unique: true }),
    col.sessions.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    col.stripeEvents.createIndex({ at: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 30 }),
  ])
  return { client, db, ...col }
}
