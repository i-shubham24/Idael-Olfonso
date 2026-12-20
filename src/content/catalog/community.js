import { media } from '../site.js'

/*
  OKYFIT EVENTS and OKYFIT COACHES.

  PLACEHOLDER: the old okyfit.com had no events. These three show the layout
  and must be replaced with the client's real events before launch. Dates are
  ISO (Swiss time). `price: 0` means free with RSVP; a price adds a ticket
  to the bag, priced by api/checkout.js from this file.
*/
export const events = [
  {
    slug: 'stronger-together-challenge',
    type: 'challenge',
    name: { de: 'Stronger Together Challenge', en: 'Stronger Together Challenge', es: 'Stronger Together Challenge' },
    start: '2027-01-11T07:00',
    end: '2027-02-07T20:00',
    place: { de: 'Online, Start in Adliswil', en: 'Online, start in Adliswil', es: 'Online, inicio en Adliswil' },
    city: 'Adliswil',
    price: 29,
    capacity: 120,
    taken: 74,
    image: media.classArmsUp,
    focus: '50% 18%',
    summary: {
      de: 'Vier Wochen mit drei Workouts pro Woche, einem Wochenplan, einem Videocall jeden Sonntag und einem Finale im Team.',
      en: 'Four weeks with three workouts a week, a weekly plan, a video call every Sunday and a finale with the team.',
      es: 'Cuatro semanas con tres workouts por semana, un plan semanal, una videollamada cada domingo y una final con el equipo.',
    },
    agenda: {
      de: ['Start und Fitnesstest', 'Drei geführte Workouts pro Woche', 'Videocall jeden Sonntag', 'Finale mit dem ganzen Team'],
      en: ['Start and fitness check', 'Three guided workouts a week', 'Video call every Sunday', 'Finale with the whole team'],
      es: ['Inicio y test de forma física', 'Tres workouts guiados por semana', 'Videollamada cada domingo', 'Final con todo el equipo'],
    },
  },
  {
    slug: 'latin-dance-night',
    type: 'event',
    name: { de: 'Latin Dance Night', en: 'Latin Dance Night', es: 'Latin Dance Night' },
    start: '2027-01-23T19:00',
    end: '2027-01-23T21:30',
    place: { de: 'Studio, Zürich', en: 'Studio, Zürich', es: 'Estudio, Zúrich' },
    city: 'Zürich',
    price: 25,
    capacity: 40,
    taken: 31,
    image: media.igGroupDance,
    focus: '50% 30%',
    summary: {
      de: 'Ein Latin Dance Workout mit Idael am Abend, danach Musik und Drinks mit der Community.',
      en: 'An evening Latin Dance workout with Idael, then music and drinks with the community.',
      es: 'Un workout de Latin Dance por la tarde con Idael, y luego música y copas con la comunidad.',
    },
    agenda: {
      de: ['Aufwärmen', '60 Minuten Latin Dance Workout', 'Dehnen', 'Musik und Drinks'],
      en: ['Warm up', '60 minutes Latin Dance Workout', 'Stretch', 'Music and drinks'],
      es: ['Calentamiento', '60 minutos de Latin Dance Workout', 'Estiramientos', 'Música y copas'],
    },
  },
  {
    slug: 'saturday-outdoor-hiit',
    type: 'meetup',
    name: { de: 'Outdoor HIIT am Samstag', en: 'Saturday Outdoor HIIT', es: 'HIIT al aire libre el sábado' },
    start: '2027-02-13T09:30',
    end: '2027-02-13T10:30',
    place: { de: 'Draussen, Adliswil', en: 'Outdoors, Adliswil', es: 'Al aire libre, Adliswil' },
    city: 'Adliswil',
    price: 0,
    capacity: 30,
    taken: 12,
    image: media.igOutdoor,
    focus: '50% 35%',
    summary: {
      de: 'Eine Stunde HIIT an der frischen Luft, offen für alle Levels. Kostenlos, bitte anmelden.',
      en: 'One hour of HIIT in the fresh air, open to every level. Free, please sign up.',
      es: 'Una hora de HIIT al aire libre, abierta a todos los niveles. Gratis, apúntate antes.',
    },
    agenda: {
      de: ['Treffen und Aufwärmen', '40 Minuten HIIT in Teams', 'Dehnen und Kaffee'],
      en: ['Meet and warm up', '40 minutes of HIIT in teams', 'Stretch and coffee'],
      es: ['Encuentro y calentamiento', '40 minutos de HIIT en equipos', 'Estiramientos y café'],
    },
  },
]

export const eventBySlug = (slug) => events.find((e) => e.slug === slug)

/*
  Coaches. Only real people: Idael first. More cards appear as coaches join
  through /coaches/apply.
*/
export const coaches = [
  {
    slug: 'idael-alfonso',
    name: 'Idael Alfonso',
    role: { de: 'Gründer und Headcoach', en: 'Founder and head coach', es: 'Fundador y head coach' },
    city: 'Adliswil',
    languages: { de: 'Spanisch, Deutsch, Englisch', en: 'Spanish, German, English', es: 'Español, alemán, inglés' },
    portrait: media.idaelPortrait,
    images: [media.idaelLaugh, media.idaelGymPortrait, media.idaelKettlebell, media.igZff],
    specialities: ['HIIT', 'Latin Dance', 'Body Fit', 'Personal Training'],
    instagram: 'https://www.instagram.com/idael_fit/',
    bio: {
      de: 'Idael hat OKYFIT gegründet. Er hat ein Diplom in Personal Training der Swiss Academy of Fitness and Sports und leitet Programme in Sportzentren in der Schweiz. In jede Einheit bringt er Musik, Tanz und lateinamerikanisches Temperament mit.',
      en: 'Idael founded OKYFIT. He holds a diploma in Personal Training from the Swiss Academy of Fitness and Sports and leads programmes at sports centres in Switzerland. He brings music, dance and Latin temperament to every session.',
      es: 'Idael fundó OKYFIT. Tiene un diploma en Personal Training de la Swiss Academy of Fitness and Sports y dirige programas en centros deportivos de Suiza. A cada sesión le pone música, baile y temperamento latino.',
    },
  },
]

export const coachBySlug = (slug) => coaches.find((c) => c.slug === slug)
