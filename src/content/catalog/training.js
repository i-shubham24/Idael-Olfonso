import { media, videos } from '../site.js'

/*
  OKYFIT TRAINING: monthly plans and the five workout styles, as on the old
  okyfit.com (December 2026). Plans are billed monthly through Stripe with a
  7 day free trial. `stripePrice` is the Stripe Price id per plan, read by
  api/subscribe.js; empty means demo mode.
*/

export const trialDays = 7

export const plans = [
  {
    id: 'ignite',
    name: 'Ignite',
    price: 17,
    stripePrice: '',
    programs: ['hiit-full-body', 'latin-dance'],
    live: false,
    coaching: 0,
    tagline: {
      de: 'Zwei Workouts auf Abruf, in deinem Tempo. Der einfache Start.',
      en: 'Two online workouts at your own pace. The easy start.',
      es: 'Dos workouts online a tu ritmo. El comienzo fácil.',
    },
  },
  {
    id: 'elevate',
    name: 'Elevate',
    price: 47,
    stripePrice: '',
    featured: true,
    programs: ['hiit-full-body', 'abs-core', 'legs-glutes', 'latin-dance', 'body-flow'],
    live: true,
    coaching: 0,
    tagline: {
      de: 'Alle fünf Workouts und alle zwei Wochen live mit dem Team.',
      en: 'All five workouts and live with the team every two weeks.',
      es: 'Los cinco workouts y en directo con el equipo cada dos semanas.',
    },
  },
  {
    id: 'peak',
    name: 'Peak',
    price: 167,
    stripePrice: '',
    programs: ['hiit-full-body', 'abs-core', 'legs-glutes', 'latin-dance', 'body-flow'],
    live: true,
    coaching: 1,
    tagline: {
      de: 'Alles aus Elevate, plus einmal im Monat ein persönliches Livecoaching.',
      en: 'Everything in Elevate, plus one personal live coaching session a month.',
      es: 'Todo lo de Elevate, más una sesión de coaching personal en directo al mes.',
    },
  },
]

/*
  `bunnyId`: the full workout film in Bunny Stream (the video's ID, from the
  Bunny dashboard). PLACEHOLDER: empty until the recordings are uploaded.
  Not secret: the server only hands out a playable link, signed and short
  lived, to members whose plan includes the workout (server/src/routes/videos.js).
*/
export const programs = [
  {
    slug: 'hiit-full-body',
    name: 'HIIT Full Body',
    family: 'Body Fit',
    minutes: 45,
    bunnyId: '',
    level: 2,
    image: media.idaelKettlebell,
    photo: media.igHiit,
    focus: '50% 6%',
    blocks: [6, 10, 20, 9],
    summary: {
      de: '45 Minuten intensive Intervalle zur Musik, für den ganzen Körper und die Ausdauer.',
      en: '45 minutes of hard intervals to music, for your whole body and your stamina.',
      es: '45 minutos de intervalos intensos con música, para todo tu cuerpo y tu resistencia.',
    },
  },
  {
    slug: 'abs-core',
    name: 'Abs & Core',
    family: 'Body Fit',
    minutes: 30,
    bunnyId: '',
    level: 2,
    image: media.classCore,
    video: videos.core,
    focus: '50% 18%',
    blocks: [5, 18, 7],
    summary: {
      de: '30 Minuten für Bauch, Rücken und Seiten. Für eine bessere Haltung.',
      en: '30 minutes for abs, back and sides. For better posture.',
      es: '30 minutos para abdomen, espalda y oblicuos. Para una mejor postura.',
    },
  },
  {
    slug: 'legs-glutes',
    name: 'Legs & Glutes',
    family: 'Body Fit',
    minutes: 30,
    bunnyId: '',
    level: 2,
    image: media.idaelGym,
    photo: media.idaelKettlebell,
    focus: '50% 0%',
    blocks: [5, 18, 7],
    summary: {
      de: 'Beine und Po gezielt kräftigen, mit und ohne Gewicht.',
      en: 'Targeted strength for legs and glutes, with and without weights.',
      es: 'Fuerza específica para piernas y glúteos, con y sin peso.',
    },
  },
  {
    slug: 'body-flow',
    name: 'Body Flow',
    family: 'Body Flow',
    minutes: 30,
    bunnyId: '',
    level: 1,
    image: media.classStretch,
    focus: '50% 20%',
    blocks: [5, 15, 10],
    summary: {
      de: 'Mobilität, Dehnung und ruhige Kraft. Für Beweglichkeit und Erholung.',
      en: 'Mobility, stretching and calm strength. For range of motion and recovery.',
      es: 'Movilidad, estiramientos y fuerza tranquila. Para tu flexibilidad y recuperación.',
    },
  },
  {
    slug: 'latin-dance',
    name: 'Latin Dance',
    family: 'Dance Workout',
    minutes: 45,
    bunnyId: '',
    level: 1,
    image: media.classDance,
    video: videos.dance,
    focus: '50% 15%',
    blocks: [8, 25, 7, 5],
    summary: {
      de: 'Tanzen zu lateinamerikanischer Musik, dazwischen Übungen zum Straffen.',
      en: 'Dancing to Latin music, with toning exercises in between.',
      es: 'Baile con música latina y ejercicios de tonificación entre medias.',
    },
  },
]

export const programBySlug = (slug) => programs.find((p) => p.slug === slug)
export const planById = (id) => plans.find((p) => p.id === id)
