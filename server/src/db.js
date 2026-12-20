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
  orders          shop and ticket orders: lines priced on the server, status
                  (pending, paid, shipped, ready, delivered, failed), tracking,
                  invoice number. The order page key is stored as a hash.
  invoices        plan invoices from Stripe (number, amount, links to Stripe's PDF).
  counters        running numbers, e.g. invoice numbers per year.
  bookings        free calls and meetings; one start time can be booked once.
  rsvps           sign ups for free events.
  applications    coach applications.
  newsletter      email, status pending or confirmed; key hash for confirm and unsubscribe.
  reminders       reminders already sent (one per person, session and kind).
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
    orders: db.collection('orders'),
    invoices: db.collection('invoices'),
    counters: db.collection('counters'),
    bookings: db.collection('bookings'),
    rsvps: db.collection('rsvps'),
    applications: db.collection('applications'),
    newsletter: db.collection('newsletter'),
    reminders: db.collection('reminders'),
  }
  await Promise.all([
    col.members.createIndex({ email: 1 }, { unique: true }),
    col.members.createIndex({ stripeCustomerId: 1 }, { unique: true, sparse: true }),
    col.loginTokens.createIndex({ hash: 1 }, { unique: true }),
    col.loginTokens.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    col.sessions.createIndex({ hash: 1 }, { unique: true }),
    col.sessions.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    col.stripeEvents.createIndex({ at: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 30 }),
    col.orders.createIndex({ number: 1 }, { unique: true }),
    col.orders.createIndex({ email: 1, createdAt: -1 }),
    col.orders.createIndex({ status: 1, createdAt: -1 }),
    col.invoices.createIndex({ stripeId: 1 }, { unique: true }),
    col.invoices.createIndex({ email: 1, paidAt: -1 }),
    col.bookings.createIndex({ start: 1 }, { unique: true, partialFilterExpression: { active: true } }),
    col.rsvps.createIndex({ event: 1, email: 1 }, { unique: true }),
    col.applications.createIndex({ createdAt: -1 }),
    col.newsletter.createIndex({ email: 1 }, { unique: true }),
    col.reminders.createIndex({ key: 1 }, { unique: true }),
    col.reminders.createIndex({ at: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 90 }),
  ])
  return { client, db, ...col }
}
