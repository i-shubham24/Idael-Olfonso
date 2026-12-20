/*
  ============================================================
  SHARED CONTENT: everything that is the same in every language.
  ============================================================
  OKYFIT brand data, contact details, media, shop settings and the booking
  calendar. Words for each area live in src/content/copy/areas/*.js, the
  catalogue (products, plans, programs, events, coaches) in src/content/catalog.

  Lines marked PLACEHOLDER must be confirmed by the client before launch.

  Photos: a path in /public ('/media/okyfit/class-dance.jpg'). Photos in
  /media/okyfit have WebP sizes next to them (-640, -1280, -1920.webp),
  made by scripts/media.py, and Img picks the right one.
*/

export const brand = {
  name: 'OKYFIT',
  slogan: 'Stronger together',
  founder: 'Idael Alfonso',
  // PLACEHOLDER: the seller name on invoices (sole trader or company name, as registered).
  legalName: 'OKYFIT, Idael Alfonso',
}

// Contact details as on the current okyfit.com: email and Adliswil. The old site shows no phone
// or WhatsApp, so both stay empty and every phone and WhatsApp link is hidden until a number is set.
export const contact = {
  phone: '',
  // Digits only, with the country code, e.g. 41791234567.
  whatsapp: '',
  email: 'idaelfit@gmail.com',
  instagram: 'https://www.instagram.com/idael_fit/',
  instagramHandle: '@idael_fit',
  followers: '186K',
  place: '8134 Adliswil, Schweiz',
  city: 'Adliswil',
  // PLACEHOLDER: Idael's Webex Personal Room, opened by "Join on Webex" on /live.
  // Looks like https://<company>.webex.com/meet/<name>. Idael finds it in Webex under Meetings > Personal Room.
  // Demo only. With the members API (VITE_MEMBERS_API) leave this empty: the room then
  // comes from the server (WEBEX_ROOM_URL), only for members, so it is not in the site's code.
  webexRoom: 'https://okyfit.webex.com/meet/idael',
}

// PLACEHOLDER: where people train with OKYFIT in person, for Google and map
// search (Schema.org data on the home, team and contact pages). Confirm the
// street and the studio or meeting point; the coordinates are Adliswil's centre until then.
export const local = {
  street: '',
  postalCode: '8134',
  city: 'Adliswil',
  region: 'ZH',
  country: 'CH',
  geo: { lat: 47.3097, lng: 8.5249 },
  areaServed: ['Adliswil', 'Zürich'],
}

// Times are always shown in Swiss time.
export const timeZone = 'Europe/Zurich'

/*
  Films, hosted here. `{q}` becomes 480 on phones and 1080 elsewhere.
*/
export const videos = {
  // Core work with a medicine ball, light studio backdrop.
  core: '/media/video/core-{q}.mp4',
  // Latin dance and footwork, light studio backdrop.
  dance: '/media/video/dance-{q}.mp4',
}

const M = '/media/okyfit/'
export const media = {
  // Classes and community
  classArmsUp: `${M}class-arms-up.jpg`,
  classStretch: `${M}class-stretch.jpg`,
  classDance: `${M}class-dance.jpg`,
  classCore: `${M}class-core.jpg`,
  memberSmile: `${M}member-smile.jpg`,
  // Idael
  idaelYellow: `${M}idael-tracksuit-yellow.jpg`,
  idaelLaugh: `${M}idael-tracksuit-laugh.jpg`,
  idaelPortrait: `${M}idael-tracksuit-portrait.jpg`,
  idaelKettlebell: `${M}idael-kettlebell.jpg`,
  idaelGym: `${M}idael-tracksuit-gym.jpg`,
  idaelGymPortrait: `${M}idael-gym-portrait.jpg`,
  idaelStretch: `${M}idael-stretch.jpg`,
  idaelMat: `${M}idael-mat.jpg`,
  idaelSmile: `${M}idael-laugh.jpg`,
  // Shop
  setModel: `${M}shop-set-model.jpg`,
  topDetail: `${M}shop-top-detail.jpg`,
  braFront: `${M}shop-bra-front.jpg`,
  braBack: `${M}shop-bra-back.jpg`,
  braOn: `${M}shop-bra-on.jpg`,
  // From Idael's Instagram (PLACEHOLDER until originals arrive)
  igHiit: '/media/ig/idael-hiit.jpg',
  igOutdoor: '/media/ig/idael-outdoor-class.jpg',
  igGroupDance: '/media/ig/idael-group-dance.jpg',
  igDuo: '/media/ig/idael-duo-jumps.jpg',
  igZff: '/media/ig/idael-zff.jpg',
  igPortrait: '/media/ig/idael-portrait.jpg',
}

/*
  Shop settings. PLACEHOLDER: rates, threshold, countries and the VAT line
  must be confirmed by the client. Prices are in CHF.
*/
export const shop = {
  currency: 'CHF',
  freeShippingFrom: 100,
  countries: ['CH', 'LI'],
  returnDays: 30,
  // Set to a rate (for example 8.1) once OKYFIT is VAT registered; null hides the VAT line.
  vatRate: null,
  delivery: [
    { id: 'economy', price: 7, days: [2, 3] },
    { id: 'priority', price: 10, days: [1, 1] },
    { id: 'pickup', price: 0, days: [2, 4] },
  ],
  // Only what Stripe takes in Switzerland. TWINT is for one-off payments (shop, tickets);
  // plans renew monthly, so they take card, Apple Pay and Google Pay.
  payments: ['twint', 'visa', 'mastercard', 'applepay', 'googlepay'],
}

/*
  Booking (free first call with a coach, on /contact). 0 = Monday, Swiss time.
  Until the live calendar is connected, availability is generated from these windows.
*/
export const availability = {
  week: [
    { day: 0, from: '06:00', to: '12:00' },
    { day: 0, from: '15:00', to: '21:00' },
    { day: 1, from: '06:00', to: '12:00' },
    { day: 1, from: '15:00', to: '21:00' },
    { day: 2, from: '06:00', to: '12:00' },
    { day: 2, from: '15:00', to: '21:00' },
    { day: 3, from: '06:00', to: '12:00' },
    { day: 3, from: '15:00', to: '21:00' },
    { day: 4, from: '06:00', to: '12:00' },
    { day: 4, from: '15:00', to: '19:00' },
    { day: 5, from: '08:00', to: '13:00' },
  ],
  stepMinutes: 30,
  minNoticeHours: 12,
  daysAhead: 42,
}

export const sessionTypes = [
  { id: 'consultation', duration: 20, confirm: false, places: ['video', 'phone'] },
  { id: 'meeting', duration: 45, confirm: true, places: ['studio', 'home', 'hotel'] },
]
