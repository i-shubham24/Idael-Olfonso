/*
  Emails the server sends (server/src/lib/mail.js), in every language.
  Plain words, no dashes; the link line is added by the server.
*/
export const emails = {
  de: {
    // The small page the email link opens: one press confirms the login.
    verify: {
      title: 'Anmelden bei OKYFIT',
      text: 'Ein Klick noch, dann bist du drin.',
      button: 'Anmelden',
      expired: 'Dieser Link ist abgelaufen oder wurde schon benutzt.',
      again: 'Neuen Link anfordern',
    },
    login: {
      subject: 'Dein Login für OKYFIT',
      hello: 'Hallo',
      text: (minutes) => `Klicke auf den Link, um dich bei OKYFIT anzumelden. Er gilt ${minutes} Minuten und funktioniert einmal.`,
      button: 'Jetzt anmelden',
      ignore: 'Du hast keinen Login angefordert? Dann ignoriere diese E-Mail einfach.',
      sign: 'Dein OKYFIT Team',
    },
  },
  en: {
    // The small page the email link opens: one press confirms the login.
    verify: {
      title: 'Sign in to OKYFIT',
      text: 'One more click and you are in.',
      button: 'Sign in',
      expired: 'This link has expired or was already used.',
      again: 'Ask for a new link',
    },
    login: {
      subject: 'Your OKYFIT login',
      hello: 'Hello',
      text: (minutes) => `Click the link to sign in to OKYFIT. It works once and for ${minutes} minutes.`,
      button: 'Sign in now',
      ignore: 'Did not ask to sign in? Just ignore this email.',
      sign: 'Your OKYFIT team',
    },
  },
  es: {
    // The small page the email link opens: one press confirms the login.
    verify: {
      title: 'Entrar en OKYFIT',
      text: 'Un clic más y estás dentro.',
      button: 'Entrar',
      expired: 'Este enlace ha caducado o ya se ha usado.',
      again: 'Pedir un enlace nuevo',
    },
    login: {
      subject: 'Tu acceso a OKYFIT',
      hello: 'Hola',
      text: (minutes) => `Haz clic en el enlace para entrar en OKYFIT. Sirve una sola vez y durante ${minutes} minutos.`,
      button: 'Entrar ahora',
      ignore: '¿No has pedido entrar? Simplemente ignora este email.',
      sign: 'Tu equipo OKYFIT',
    },
  },
}
