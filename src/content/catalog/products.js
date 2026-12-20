import { media } from '../site.js'

/*
  OKYFIT SHOP catalogue. This file is also the price authority for the
  checkout API (api/checkout.js imports it), so a price changed here changes
  what customers pay. Never trust prices sent by the browser.

  Words: a plain string is the same in every language; { de, en, es } is translated.
  `images[0]` is the main photo, `images[1]` shows on hover in the grid.

  PLACEHOLDER: sizes, stock and the tracksuit (no price yet, so it shows as
  "coming soon") must be confirmed by the client. Old okyfit.com listed the
  three apparel pieces in black only, SKU 1001 to 1003.
*/

export const colours = {
  black: { hex: '#111113', name: { de: 'Schwarz', en: 'Black', es: 'Negro' } },
  grey: { hex: '#cfd0d2', name: { de: 'Hellgrau', en: 'Light grey', es: 'Gris claro' } },
  mustard: { hex: '#d6a72a', name: { de: 'Senfgelb', en: 'Mustard', es: 'Mostaza' } },
}

export const categories = [
  { id: 'women', name: { de: 'Damen', en: 'Women', es: 'Mujer' } },
  { id: 'unisex', name: { de: 'Unisex', en: 'Unisex', es: 'Unisex' } },
  { id: 'accessories', name: { de: 'Accessoires', en: 'Accessories', es: 'Accesorios' } },
  { id: 'gear', name: { de: 'Ausrüstung', en: 'Gear', es: 'Equipamiento' } },
]

const SOFT_FABRIC = '51% Polyamid, 38% Polyester, 11% Elasthan'
const SOFT_FABRIC_EN = '51% polyamide, 38% polyester, 11% elastane'
const SOFT_FABRIC_ES = '51% poliamida, 38% poliéster, 11% elastano'

export const products = [
  {
    sku: '1001',
    slug: 'curvelift-leggings',
    oldSlug: 'sculpt-leggings',
    name: 'CurveLift Leggings',
    category: 'women',
    collection: 'soft',
    price: 70,
    badge: 'new',
    colours: ['black'],
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    soldOut: [],
    images: [media.setModel, media.braFront, media.topDetail, media.braBack],
    focus: ['50% 30%', '50% 40%', '50% 40%', '50% 40%'],
    tagline: { de: 'Formt, hält, rutscht nicht.', en: 'Shapes, holds, never slips.', es: 'Moldea, sujeta, no se mueve.' },
    text: {
      de: 'Leggings, die formen und heben und sich wie eine zweite Haut anfühlen. Der Stoff ist butterweich und dehnt sich mit jeder Bewegung. Der hohe Bund sitzt fest und rollt auch bei Sprüngen und harten Einheiten nicht herunter.',
      en: 'Leggings that shape and lift and feel like a second skin. The fabric is buttery soft and stretches with every move. The high waistband stays put and does not roll down, even through jumps and hard sessions.',
      es: 'Leggings que moldean y levantan y se sienten como una segunda piel. El tejido es suavísimo y se estira con cada movimiento. La cintura alta se queda en su sitio y no se enrolla, ni con saltos ni en sesiones duras.',
    },
    points: {
      de: ['Hoher, formender Bund', 'Blickdicht bei tiefen Squats', 'Nahtlose Kompression', 'OKYFIT Logo am Bund'],
      en: ['High, shaping waistband', 'Squat proof', 'Seamless compression', 'OKYFIT mark on the waist'],
      es: ['Cintura alta que moldea', 'Opacos en sentadillas', 'Compresión sin costuras', 'Logo OKYFIT en la cintura'],
    },
    fabric: { de: SOFT_FABRIC, en: SOFT_FABRIC_EN, es: SOFT_FABRIC_ES },
    care: { de: 'Bei 30 Grad auf links waschen. Nicht in den Tumbler.', en: 'Wash inside out at 30 degrees. Do not tumble dry.', es: 'Lavar del revés a 30 grados. No usar secadora.' },
    pairs: ['softslip-bra', 'softmove-top'],
  },
  {
    sku: '1002',
    slug: 'softslip-bra',
    oldSlug: 'softslip-bra',
    name: 'SoftSlip Bra',
    category: 'women',
    collection: 'soft',
    price: 40,
    badge: 'new',
    colours: ['black'],
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    soldOut: [],
    images: [media.braFront, media.braBack, media.braOn, media.setModel],
    focus: ['50% 20%', '50% 30%', '50% 30%', '50% 30%'],
    tagline: { de: 'Mittlerer Halt, ganz leicht an und aus.', en: 'Medium support, easy on and off.', es: 'Sujeción media, fácil de poner y quitar.' },
    text: {
      de: 'Ein BH fürs Training mit mittlerem Halt, der sich mit deinem Körper bewegt. Sehr weich und flexibel, die Träger bilden im Rücken ein Y. Er lässt sich vor dem Training leicht anziehen und danach ebenso leicht ausziehen, auch nach einer harten Einheit.',
      en: 'A medium support sports bra that moves with your body. Very soft and flexible, with a Y back. Easy to put on before training and just as easy to take off after, even after a hard session.',
      es: 'Un sujetador deportivo de sujeción media que se mueve con tu cuerpo. Muy suave y flexible, con espalda en Y. Fácil de poner antes de entrenar e igual de fácil de quitar después, incluso tras una sesión dura.',
    },
    points: {
      de: ['Mittlerer Halt', 'Träger im Y, Schultern frei', 'Leicht an und aus', 'Passt zu CurveLift und SoftMove'],
      en: ['Medium support', 'Y back, shoulders free', 'Easy on and off', 'Matches CurveLift and SoftMove'],
      es: ['Sujeción media', 'Espalda en Y, hombros libres', 'Fácil de poner y quitar', 'Combina con CurveLift y SoftMove'],
    },
    fabric: { de: SOFT_FABRIC, en: SOFT_FABRIC_EN, es: SOFT_FABRIC_ES },
    care: { de: 'Bei 30 Grad waschen, flach trocknen.', en: 'Wash at 30 degrees, dry flat.', es: 'Lavar a 30 grados, secar en plano.' },
    pairs: ['curvelift-leggings', 'softmove-top'],
  },
  {
    sku: '1003',
    slug: 'softmove-top',
    oldSlug: 'soft-move-top',
    name: 'SoftMove Top',
    category: 'women',
    collection: 'soft',
    price: 40,
    badge: 'new',
    colours: ['black'],
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    soldOut: [],
    images: [media.topDetail, media.setModel, media.braOn, media.braBack],
    focus: ['50% 30%', '50% 25%', '50% 30%', '50% 30%'],
    tagline: { de: 'Fürs Training und für danach.', en: 'For training and for after.', es: 'Para entrenar y para después.' },
    text: {
      de: 'Ein Top, das bequem sitzt und gut aussieht. Sehr weich und flexibel, so leicht an und aus wie der passende BH. Schlicht genug für den Alltag, gemacht fürs Training.',
      en: 'A top that is comfortable and looks sharp. Very soft and flexible, as easy on and off as the matching bra. Plain enough for every day, made to train in.',
      es: 'Un top cómodo que queda genial. Muy suave y flexible, tan fácil de poner y quitar como el sujetador a juego. Sencillo para el día a día, hecho para entrenar.',
    },
    points: {
      de: ['Kurzer, gerader Schnitt', 'Sehr weich und dehnbar', 'Leicht an und aus', 'Passt zu CurveLift'],
      en: ['Cropped, straight cut', 'Very soft and stretchy', 'Easy on and off', 'Matches CurveLift'],
      es: ['Corte corto y recto', 'Muy suave y elástico', 'Fácil de poner y quitar', 'Combina con CurveLift'],
    },
    fabric: { de: SOFT_FABRIC, en: SOFT_FABRIC_EN, es: SOFT_FABRIC_ES },
    care: { de: 'Bei 30 Grad waschen, flach trocknen.', en: 'Wash at 30 degrees, dry flat.', es: 'Lavar a 30 grados, secar en plano.' },
    pairs: ['curvelift-leggings', 'softslip-bra'],
  },
  {
    sku: '2001',
    slug: 'team-tracksuit',
    name: 'Team Tracksuit',
    category: 'unisex',
    collection: 'team',
    // PLACEHOLDER: no price yet. `price: null` shows "coming soon" and a notify form instead of a bag button.
    price: null,
    badge: 'soon',
    colours: ['grey', 'mustard'],
    sizes: ['S', 'M', 'L', 'XL'],
    soldOut: [],
    images: [media.idaelPortrait, media.idaelYellow, media.idaelLaugh, media.idaelGym],
    focus: ['50% 20%', '50% 25%', '50% 20%', '50% 30%'],
    imagesByColour: { grey: [media.idaelPortrait, media.idaelLaugh, media.idaelGym], mustard: [media.idaelYellow] },
    tagline: { de: 'Das Outfit der Coaches.', en: 'What the coaches wear.', es: 'Lo que llevan los coaches.' },
    text: {
      de: 'Hoodie mit Reissverschluss und Shorts aus weichem Scubamaterial. Das tragen die OKYFIT Coaches auf dem Weg ins Training, an Events und danach.',
      en: 'Zip hoodie and shorts in a soft scuba fabric. The OKYFIT coaches wear it on the way to training, at events and after.',
      es: 'Sudadera con cremallera y shorts de tejido scuba suave. Los coaches de OKYFIT lo llevan de camino al entreno, en eventos y después.',
    },
    points: {
      de: ['Hoodie mit Reissverschluss und Brusttasche', 'Shorts mit Reissverschlusstaschen', 'Zwei Farben'],
      en: ['Zip hoodie with chest pocket', 'Shorts with zip pockets', 'Two colours'],
      es: ['Sudadera con cremallera y bolsillo en el pecho', 'Shorts con bolsillos con cremallera', 'Dos colores'],
    },
    fabric: { de: 'Details folgen.', en: 'Details to follow.', es: 'Detalles próximamente.' },
    care: { de: 'Details folgen.', en: 'Details to follow.', es: 'Detalles próximamente.' },
    pairs: ['curvelift-leggings'],
  },
]

export const productBySlug = (slug) => products.find((p) => p.slug === slug)
export const productBySku = (sku) => products.find((p) => p.sku === sku)
export const isBuyable = (p) => p && typeof p.price === 'number'
