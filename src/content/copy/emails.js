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
    // Sign up with email and password: the link confirms the address.
    signup: {
      subject: 'Bestätige deine E-Mail für OKYFIT',
      hello: 'Willkommen bei OKYFIT',
      text: (minutes) => `Bestätige deine E-Mail mit dem Link, dann ist dein Konto bereit. Er gilt ${minutes} Minuten und funktioniert einmal.`,
      button: 'E-Mail bestätigen',
      ignore: 'Du hast dich nicht registriert? Dann ignoriere diese E-Mail einfach.',
      sign: 'Dein OKYFIT Team',
    },
    // Someone signed up with an email that already has a password.
    exists: {
      subject: 'Du hast schon ein OKYFIT Konto',
      hello: 'Hallo',
      text: (minutes) => `Mit dieser E-Mail gibt es schon ein Konto. Mit dem Link meldest du dich direkt an. Er gilt ${minutes} Minuten. Passwort vergessen? Setze es auf der Login Seite neu.`,
      button: 'Jetzt anmelden',
      ignore: 'Das warst nicht du? Dann ignoriere diese E-Mail einfach. Dein Konto bleibt wie es ist.',
      sign: 'Dein OKYFIT Team',
    },
    reset: {
      subject: 'Neues Passwort für OKYFIT',
      hello: 'Hallo',
      text: (minutes) => `Mit dem Link legst du ein neues Passwort fest. Er gilt ${minutes} Minuten und funktioniert einmal.`,
      button: 'Neues Passwort festlegen',
      ignore: 'Du hast kein neues Passwort angefordert? Dann ignoriere diese E-Mail. Dein Passwort bleibt wie es ist.',
      sign: 'Dein OKYFIT Team',
    },
    // The page the reset email opens.
    resetPage: {
      title: 'Neues Passwort',
      text: 'Mindestens 8 Zeichen. Danach bist du gleich angemeldet.',
      label: 'Neues Passwort',
      button: 'Speichern und anmelden',
      short: 'Bitte mindestens 8 Zeichen.',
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
    // Sign up with email and password: the link confirms the address.
    signup: {
      subject: 'Confirm your email for OKYFIT',
      hello: 'Welcome to OKYFIT',
      text: (minutes) => `Confirm your email with the link and your account is ready. It works once and for ${minutes} minutes.`,
      button: 'Confirm email',
      ignore: 'Did not sign up? Just ignore this email.',
      sign: 'Your OKYFIT team',
    },
    // Someone signed up with an email that already has a password.
    exists: {
      subject: 'You already have an OKYFIT account',
      hello: 'Hello',
      text: (minutes) => `There is already an account with this email. The link signs you straight in and works for ${minutes} minutes. Forgot your password? Set a new one on the login page.`,
      button: 'Sign in now',
      ignore: 'Not you? Just ignore this email. Your account stays as it is.',
      sign: 'Your OKYFIT team',
    },
    reset: {
      subject: 'New password for OKYFIT',
      hello: 'Hello',
      text: (minutes) => `Use the link to set a new password. It works once and for ${minutes} minutes.`,
      button: 'Set new password',
      ignore: 'Did not ask for a new password? Just ignore this email. Your password stays as it is.',
      sign: 'Your OKYFIT team',
    },
    // The page the reset email opens.
    resetPage: {
      title: 'New password',
      text: 'At least 8 characters. You are signed in right after.',
      label: 'New password',
      button: 'Save and sign in',
      short: 'Please use at least 8 characters.',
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
    // Sign up with email and password: the link confirms the address.
    signup: {
      subject: 'Confirma tu email para OKYFIT',
      hello: 'Bienvenido a OKYFIT',
      text: (minutes) => `Confirma tu email con el enlace y tu cuenta estará lista. Sirve una sola vez y durante ${minutes} minutos.`,
      button: 'Confirmar email',
      ignore: '¿No te has registrado? Simplemente ignora este email.',
      sign: 'Tu equipo OKYFIT',
    },
    // Someone signed up with an email that already has a password.
    exists: {
      subject: 'Ya tienes una cuenta OKYFIT',
      hello: 'Hola',
      text: (minutes) => `Ya existe una cuenta con este email. El enlace te hace entrar directamente y sirve durante ${minutes} minutos. ¿Olvidaste la contraseña? Crea una nueva en la página de acceso.`,
      button: 'Entrar ahora',
      ignore: '¿No has sido tú? Simplemente ignora este email. Tu cuenta sigue igual.',
      sign: 'Tu equipo OKYFIT',
    },
    reset: {
      subject: 'Nueva contraseña para OKYFIT',
      hello: 'Hola',
      text: (minutes) => `Con el enlace eliges una nueva contraseña. Sirve una sola vez y durante ${minutes} minutos.`,
      button: 'Elegir nueva contraseña',
      ignore: '¿No has pedido una nueva contraseña? Simplemente ignora este email. Tu contraseña sigue igual.',
      sign: 'Tu equipo OKYFIT',
    },
    // The page the reset email opens.
    resetPage: {
      title: 'Nueva contraseña',
      text: 'Al menos 8 caracteres. Después entras directamente.',
      label: 'Nueva contraseña',
      button: 'Guardar y entrar',
      short: 'Usa al menos 8 caracteres.',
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
