/*
  Words for /live: the dates when Idael trains live on Webex, and the button
  that opens his Webex Personal Room.

  Note for Idael (not shown to visitors): with the members API on, only
  signed-in members whose plan includes the session get the room link, from
  the server, while the session is open. Keep the Personal Room locked in
  Webex anyway, so a forwarded link still waits in the lobby.
*/
export default {
  de: {
    title: 'Live',
    faq: {
      title: 'Fragen',
      items: [
        { q: 'Wie oft ist OKYFIT live?', a: 'Alle zwei Wochen trainiert Idael 45 Minuten live mit dem Team. Mit Peak kommt einmal im Monat ein persönliches Livecoaching dazu.' },
        { q: 'Welche Pläne enthalten das Livetraining?', a: 'Elevate und Peak. Ignite enthält zwei Workouts auf Abruf, aber kein Livetraining.' },
        { q: 'Wie komme ich in die Live Einheit?', a: 'Melde dich an und öffne die Live Seite. 15 Minuten vor Beginn wird der Knopf aktiv und öffnet Idaels Webex Raum.' },
        { q: 'Muss ich etwas installieren?', a: 'Nein. Webex läuft im Browser. Auf Handy oder Tablet geht es mit der Webex App am besten.' },
        { q: 'Sehen mich die anderen?', a: 'Nur wenn du willst. Die Kamera ist freiwillig, mit Mikrofon kannst du direkt Fragen stellen.' },
        { q: 'Werde ich erinnert?', a: 'Ja. Mitglieder bekommen am Tag davor und 15 Minuten vor Beginn eine E-Mail.' },
        { q: 'In welcher Zeitzone sind die Termine?', a: 'Alle Zeiten sind Schweizer Zeit.' },
      ],
    },
    kicker: 'OKYFIT Live',
    hero: {
      title: 'Live mit|Idael',
      lead: 'Hier findest du alle Termine, an denen Idael live auf Webex trainiert. Ein Klick, und du bist dabei.',
      next: 'Nächster Termin',
      how: 'So funktioniert es',
    },
    types: {
      team: 'Livetraining mit dem Team',
      coaching: 'Persönliches Livecoaching',
    },
    forPlans: 'Für',
    status: {
      live: 'Jetzt live',
      open: 'Der Raum ist offen. Komm rein, Idael lässt dich gleich herein.',
      join: 'Auf Webex beitreten',
      signIn: 'Anmelden und beitreten',
      upgrade: (plans) => `Live ist in ${plans} dabei`,
      opening: 'Raum wird geöffnet',
      failed: 'Der Raum lässt sich gerade nicht öffnen. Lade die Seite neu.',
      next: 'Nächster Termin',
      startsIn: 'Beginnt in',
      units: { days: 'Tg.', hours: 'Std.', minutes: 'Min.' },
      opensAt: (time) => `Der Knopf wird um ${time} aktiv, 15 Minuten vor Beginn.`,
      soon: 'Noch nicht offen',
      addCal: 'In Google Kalender eintragen',
      remind: 'Mitglieder bekommen am Vortag und 15 Minuten vor dem Start eine Erinnerung per E-Mail.',
      none: 'Neue Termine folgen bald.',
      noneText: 'Idael plant gerade die nächsten Livetrainings. Schau bald wieder vorbei.',
    },
    list: {
      title: 'Nächste Termine',
      zone: 'Alle Zeiten in Schweizer Zeit.',
      minutes: 'Min.',
      addCal: 'Google Kalender',
      to: 'bis',
    },
    how: {
      title: 'So funktioniert es',
      steps: [
        { title: 'Knopf drücken', text: 'Ab 15 Minuten vor Beginn wird der Knopf aktiv und öffnet Idaels Webex Raum.' },
        { title: 'Browser oder App', text: 'Webex läuft im Browser ohne Installation. Auf Handy und Tablet geht es mit der Webex App am besten.' },
        { title: 'Kamera freiwillig', text: 'Du entscheidest, ob man dich sieht. Mit Mikrofon kannst du direkt Fragen stellen.' },
        { title: 'Kurz warten', text: 'Gib deinen Namen wie bei deinem Plan ein. Idael lässt dich herein, sobald es losgeht.' },
      ],
    },
    plans: {
      title: 'Live ist in Elevate und Peak dabei',
      text: 'Elevate: alle zwei Wochen live mit dem Team. Peak: dazu einmal im Monat dein persönliches Livecoaching.',
      cta: 'Pläne ansehen',
    },
    ics: {
      description: (url) => `Beitreten über die OKYFIT Live Seite: ${url}`,
      location: 'Webex',
    },
  },
  en: {
    title: 'Live',
    faq: {
      title: 'Questions',
      items: [
        { q: 'How often is OKYFIT live?', a: 'Every two weeks Idael trains live with the team for 45 minutes. Peak adds a personal live coaching session once a month.' },
        { q: 'Which plans include live training?', a: 'Elevate and Peak. Ignite includes two on demand workouts but no live training.' },
        { q: 'How do I join a live session?', a: 'Sign in and open the Live page. The button turns on 15 minutes before the start and opens Idael’s Webex room.' },
        { q: 'Do I need to install anything?', a: 'No. Webex runs in your browser. On a phone or tablet the Webex app works best.' },
        { q: 'Will others see me?', a: 'Only if you want. The camera is optional, and with a microphone you can ask questions directly.' },
        { q: 'Will I get a reminder?', a: 'Yes. Members get an email the day before and 15 minutes before the start.' },
        { q: 'Which time zone are the dates in?', a: 'All times are Swiss time.' },
      ],
    },
    kicker: 'OKYFIT Live',
    hero: {
      title: 'Live with|Idael',
      lead: 'Every date when Idael trains live on Webex, in one place. One click and you are in.',
      next: 'Next session',
      how: 'How it works',
    },
    types: {
      team: 'Live training with the team',
      coaching: 'Personal live coaching',
    },
    forPlans: 'For',
    status: {
      live: 'Live now',
      open: 'The room is open. Come in, Idael will let you in shortly.',
      join: 'Join on Webex',
      signIn: 'Sign in to join',
      upgrade: (plans) => `Live is part of ${plans}`,
      opening: 'Opening the room',
      failed: 'The room will not open just now. Reload the page.',
      next: 'Next session',
      startsIn: 'Starts in',
      units: { days: 'd', hours: 'h', minutes: 'min' },
      opensAt: (time) => `The button turns on at ${time}, 15 minutes before the start.`,
      soon: 'Not open yet',
      addCal: 'Add to Google Calendar',
      remind: 'Members get an email reminder the day before and 15 minutes before the start.',
      none: 'New dates coming soon.',
      noneText: 'Idael is planning the next live sessions. Check back soon.',
    },
    list: {
      title: 'Upcoming sessions',
      zone: 'All times in Swiss time.',
      minutes: 'min',
      addCal: 'Google Calendar',
      to: 'to',
    },
    how: {
      title: 'How it works',
      steps: [
        { title: 'Press the button', text: 'From 15 minutes before the start the button turns on and opens Idael’s Webex room.' },
        { title: 'Browser or app', text: 'Webex runs in your browser with nothing to install. On a phone or tablet the Webex app works best.' },
        { title: 'Camera optional', text: 'You decide whether people see you. With a microphone you can ask questions directly.' },
        { title: 'A short wait', text: 'Enter the name you use for your plan. Idael lets you in as soon as it starts.' },
      ],
    },
    plans: {
      title: 'Live comes with Elevate and Peak',
      text: 'Elevate: live with the team every two weeks. Peak: plus your personal live coaching once a month.',
      cta: 'See the plans',
    },
    ics: {
      description: (url) => `Join from the OKYFIT Live page: ${url}`,
      location: 'Webex',
    },
  },
  es: {
    title: 'Live',
    faq: {
      title: 'Preguntas',
      items: [
        { q: '¿Cada cuánto hay clases en directo?', a: 'Cada dos semanas Idael entrena en directo con el equipo durante 45 minutos. Con Peak tienes además un coaching personal en directo una vez al mes.' },
        { q: '¿Qué planes incluyen el entrenamiento en directo?', a: 'Elevate y Peak. Ignite incluye dos entrenamientos a la carta, pero no el directo.' },
        { q: '¿Cómo entro en una sesión en directo?', a: 'Inicia sesión y abre la página Live. El botón se activa 15 minutos antes del inicio y abre la sala de Webex de Idael.' },
        { q: '¿Tengo que instalar algo?', a: 'No. Webex funciona en el navegador. En el móvil o la tableta va mejor con la app de Webex.' },
        { q: '¿Me verán los demás?', a: 'Solo si quieres. La cámara es opcional y con micrófono puedes hacer preguntas directamente.' },
        { q: '¿Me avisáis antes?', a: 'Sí. Los miembros reciben un email el día antes y 15 minutos antes del inicio.' },
        { q: '¿En qué zona horaria están las fechas?', a: 'Todas las horas son en hora suiza.' },
      ],
    },
    kicker: 'OKYFIT Live',
    hero: {
      title: 'En directo|con Idael',
      lead: 'Todas las fechas en las que Idael entrena en directo por Webex, en un solo sitio. Un clic y estás dentro.',
      next: 'Próxima sesión',
      how: 'Cómo funciona',
    },
    types: {
      team: 'Entreno en directo con el equipo',
      coaching: 'Coaching personal en directo',
    },
    forPlans: 'Para',
    status: {
      live: 'En directo',
      open: 'La sala está abierta. Entra, Idael te dejará pasar enseguida.',
      join: 'Entrar en Webex',
      signIn: 'Inicia sesión para entrar',
      upgrade: (plans) => `El directo está en ${plans}`,
      opening: 'Abriendo la sala',
      failed: 'Ahora mismo la sala no se abre. Recarga la página.',
      next: 'Próxima sesión',
      startsIn: 'Empieza en',
      units: { days: 'd', hours: 'h', minutes: 'min' },
      opensAt: (time) => `El botón se activa a las ${time}, 15 minutos antes del inicio.`,
      soon: 'Aún no está abierta',
      addCal: 'Añadir a Google Calendar',
      remind: 'Los miembros reciben un recordatorio por email el día antes y 15 minutos antes del inicio.',
      none: 'Pronto habrá nuevas fechas.',
      noneText: 'Idael está planificando las próximas sesiones en directo. Vuelve pronto.',
    },
    list: {
      title: 'Próximas sesiones',
      zone: 'Todas las horas en hora suiza.',
      minutes: 'min',
      addCal: 'Google Calendar',
      to: 'a',
    },
    how: {
      title: 'Cómo funciona',
      steps: [
        { title: 'Pulsa el botón', text: 'Desde 15 minutos antes del inicio el botón se activa y abre la sala de Webex de Idael.' },
        { title: 'Navegador o app', text: 'Webex funciona en el navegador sin instalar nada. En el móvil o la tablet, mejor con la app de Webex.' },
        { title: 'Cámara opcional', text: 'Tú decides si te ven. Con micrófono puedes hacer preguntas directamente.' },
        { title: 'Espera un momento', text: 'Escribe el nombre que usas en tu plan. Idael te deja entrar en cuanto empieza.' },
      ],
    },
    plans: {
      title: 'El directo va con Elevate y Peak',
      text: 'Elevate: en directo con el equipo cada dos semanas. Peak: además, tu coaching personal en directo una vez al mes.',
      cta: 'Ver los planes',
    },
    ics: {
      description: (url) => `Entra desde la página OKYFIT Live: ${url}`,
      location: 'Webex',
    },
  },
}
