/* ✍️ Las palabras del sitio: la portada y Kids, en español y en inglés. Una sola copia.
 * La voz es la de «La voz de Triggui» (Cerebro, temas/triggui/documentos/2026-12-22_la-voz-de-triggui.md): lo que se dice aquí se
 * dice igual en el correo, en WhatsApp, en la app y en Stripe. Los planes salen de PLANES y de ningún otro lado.
 * Después de cambiar algo: node scripts/construye.mjs, y las pruebas. */

export const WHATSAPP = { liga: 'https://wa.me/5215532394017', es: '55 3239 4017', en: '+52 55 3239 4017' };
export const MI_PLAN = 'https://billing.stripe.com/p/login/fZueVf0Jg5UgeCQ8n324000';
export const APP = { web: 'https://app.triggui.com/', kids: 'https://app.triggui.com/kids/', iphone: 'https://apps.apple.com/mx/app/triggui/id6752839016', android: 'https://play.google.com/store/apps/details?id=com.triggui.app', espiral: 'https://app.triggui.com/mi/' };

/* 💳 La página de pago con la marca de Triggui (/api/pagar). Prendida el 22 de diciembre de 2026, con la clave que puso Badir en Vercel
 * (STRIPE_PAGO_CLAVE). Si la función falla o tarda, el botón se va a la liga de pago de siempre; con false, los botones ni le preguntan. */
export const PAGO_PROPIO = true;

/* El plan lo decide el importe (Stripe y el Apps Script); aquí solo se dicen su nombre, su precio y su liga. */
export const PLANES = [
  { id: 'basico', evento: 'mensual_basico', valor: 129, precio: '$129', liga: 'https://buy.stripe.com/7sYeVfgIebeAbqEdHn24007' },
  { id: 'completo', evento: 'mensual', valor: 149, precio: '$149', liga: 'https://buy.stripe.com/8x2dRb4Zw6YkcuIbzf24003' },
  { id: 'anual', evento: 'anual', valor: 1490, precio: '$1,490', liga: 'https://buy.stripe.com/00w7sN2Ro96s0M0fPv24004' }
];

const comun = {
  es: {
    menu: 'Abrir menú', cierra: 'Cerrar menú', idioma: 'Idioma',
    nombre: 'Tu nombre', correo: 'Tu correo', pais: 'País', tel: 'Tu WhatsApp (opcional)', trampa: 'No llenar',
    letra: '28 días gratis, sin datos de pago. Al enviarlo aceptas el <a href="/privacy">aviso de privacidad</a>.',
    planes_h: 'Elige tu plan', planes_p: 'Empieza con 28 días gratis. Después, el que prefieras.', mas: 'El más elegido', mes: 'MXN al mes', anio: 'MXN al año',
    ahorro: '<s>$1,788</s> Ahorras $298', stripe: 'El pago es en la página segura de Stripe, a nombre de Trestme, la empresa de Triggui. Cancelas cuando quieras en <a href="' + MI_PLAN + '">Mi plan</a>.',
    basico: 'Básico', completo: 'Completo', anual: 'Anual', elegir: 'Elegir ',
    preguntas_h: 'Preguntas', iphone: 'iPhone', android: 'Android', navegador: 'En el navegador',
    pie: { triggui: 'Triggui', libros: 'Los libros', planes: 'Planes', espiral: 'Tu Espiral', kids: 'Triggui Kids', adultos: 'Triggui para ti', gift: 'Trigguift', cuenta: 'Tu cuenta', mi_espiral: 'Entrar a mi Espiral', mi_plan: 'Mi plan', app: 'La app',
      contacto: 'Contacto', privacidad: 'Privacidad', terminos: 'Términos', casa: 'Triggui es de', y: 'como' }
  },
  en: {
    menu: 'Open menu', cierra: 'Close menu', idioma: 'Language',
    nombre: 'Your name', correo: 'Your email', pais: 'Country', tel: 'Your WhatsApp (optional)', trampa: 'Leave empty',
    letra: 'Free for 28 days, no payment details. By sending it you accept the <a href="/en/privacy">privacy notice</a>.',
    planes_h: 'Choose your plan', planes_p: 'Start with 28 days free. Then, whichever you prefer.', mas: 'Most chosen', mes: 'MXN a month', anio: 'MXN a year',
    ahorro: '<s>$1,788</s> You save $298', stripe: 'You pay on Stripe\'s secure page, to Trestme, the company behind Triggui. Cancel whenever you like in <a href="' + MI_PLAN + '">My plan</a>.',
    basico: 'Basic', completo: 'Complete', anual: 'Annual', elegir: 'Choose ',
    preguntas_h: 'Questions', iphone: 'iPhone', android: 'Android', navegador: 'In your browser',
    pie: { triggui: 'Triggui', libros: 'The books', planes: 'Plans', espiral: 'Your Spiral', kids: 'Triggui Kids', adultos: 'Triggui for you', gift: 'Trigguift', cuenta: 'Your account', mi_espiral: 'Enter my Spiral', mi_plan: 'My plan', app: 'The app',
      contacto: 'Contact', privacidad: 'Privacy', terminos: 'Terms', casa: 'Triggui is made by', y: 'like' }
  }
};

export const TEXTOS = {
  adultos: {
    es: {
      ...comun.es, titulo: 'Triggui · Una señal para mejorar tu ánimo',
      descripcion: 'Cada lunes, una pregunta. Tocas un botón y te encuentra un libro. Treinta segundos que dan ganas de abrirlo. 28 días gratis.',
      h1: 'Una señal para mejorar tu ánimo.', sub: 'Cada lunes, una pregunta. Tocas un botón y te encuentra un libro. Treinta segundos que dan ganas de abrirlo.',
      cta: 'Quiero mi primer libro', cta_corto: 'Quiero mi libro', wa: 'Pedirlo por WhatsApp', wa_texto: 'Quiero mi libro', bajo_cta: '28 días gratis, sin datos de pago.',
      nav: [['#libros', 'Libros', 'Los que ya llegaron'], ['#espiral', 'Tu Espiral', 'Donde se quedan los que te gustaron'], ['#planes', 'Planes', 'Desde $129 al mes'], ['/kids/', 'Kids', 'Un cuento que abre un libro'], ['/trigguift/', 'Trigguift', 'Una pieza hecha a mano y un libro']],
      demo: { barra: 'Cuenta de empresa', semana: 'Tu libro de esta semana: ', abre: 'Ábrelo aquí: ', mas: 'Leer más', salida: '¿Cambios o una pausa? Escribe AJUSTES. Para dejar estos mensajes, escribe BAJA.', pie: 'Su tarjeta, su melodía o su video: toca y te llega',
        pregunta: { hola: '¡Hola! ', toca: 'Toca uno y mira qué libro te encuentra.', salida: 'Cambios, una pausa o ya no recibirlos: escribe AJUSTES.', pie: 'Una señal para mejorar tu ánimo', cerrado: 'Aquí está tu libro.\n\n*¿Dónde lo abro?*', lugares: ['Al principio', 'A la mitad', 'Casi al final'], toco: 'Te tocó esta página de ', manda: 'Si te acordaste de alguien, mándasela.', abre: '📖 Abrir mi libro', de: '', ruta: '', uno: ['Uno por lunes: hoy te encontró ', '.\n\nEl próximo hay otra pregunta.'] },
        ayuda: 'Es la de esta semana. Toca un botón: así te contesta.', fin: 'Así llega cada lunes, con otra pregunta.', fin_cta: 'Quiero el mío', abajo: 'Ir al último mensaje', escribe: 'escribiendo…', escucha: '🎧 Escucharla', pausa: '⏸ Pausa', ver: '🎬 Ver el video', consigue: '📖 Abrirlo', de: ', de ', min: ' min',
        libro: 'Si ya lo tienes, ábrelo en cualquier página y lee un párrafo. Si todavía no, aquí lo consigues.',
        sigue: { tarjeta: '¿Te dieron ganas de abrirlo?', melodia: '¿Con qué sigues?', video: '¿Te quedaste con ganas de más?', libro: 'Mientras lo abres:' } },
      libros_h: 'Los que ya llegaron', libros_p: 'Lee uno. Son treinta segundos.', abrir: 'Abrir el libro', oir: 'Oír su melodía', parar: 'Pausar', portada: 'Portada de', edicion: 'Edición', antes: 'Anteriores', despues: 'Siguientes',
      alta_h: 'Tu primer libro llega hoy', pasos: [['Hoy', 'Tu primer libro, en tu correo. Si pones tu WhatsApp, también te llega ahí.'], ['Cada lunes y cada jueves', 'Un libro nuevo, con su tarjeta, su melodía y su video. El lunes, además, la pregunta de la semana.'], ['El último día', 'Te avisamos. Si eliges un plan, siguen llegando. Si no, dejamos de escribirte y no se te cobra nada.']],
      wa_nota: 'Si lo pones, Triggui te manda por ahí tu primer libro. Es uno solo.',
      espiral_h: 'Tu Espiral', espiral_p: 'Ahí se quedan los libros que mejoraron tu ánimo.', espiral_p2: 'Cuando uno te guste, toca 😍 y se guarda con su tarjeta, su melodía y su video. El día que lo necesites, ahí está.', espiral_a: 'Entrar a mi Espiral',
      manifiesto: ['Si el impulso nace de ti, el libro ya está ahí.', 'Si el impulso lo generamos nosotros, te damos la idea que te hace abrirlo.', 'Dos caminos. Un resultado: abres el libro.'],
      incluye: { basico: ['Un libro cada lunes en tu correo', 'Su tarjeta, su melodía y su video', 'Tu Espiral 🌀'], completo: ['Dos libros a la semana en tu correo, lunes y jueves', '<b>Cada lunes, por WhatsApp, un libro para cómo llegas</b>', 'Su tarjeta, su melodía y su video', 'Tu Espiral 🌀'], anual: ['Todo lo de Completo por un año', '<b>Dos meses gratis:</b> pagas 10 y recibes 12'] },
      otro: '¿Es para leer con tus niños? <a href="/kids/#planes">Ver los planes de Kids</a>.',
      familia_h: 'También en Triggui', familia: [
        { t: 'Triggui Kids', p: 'Un cuento que abre un libro. Para leer en voz alta con niños de 3 a 8 años.', ligas: [['/kids/', 'Conocer Kids', 'familia_kids']] },
        { t: 'La app', p: 'Es gratis. Ahí te espera la pregunta de la semana: un toque y te llega un libro cerrado. Ábrelo donde quieras y mira qué página te toca.', ligas: [[APP.iphone, 'iPhone', 'app_iphone'], [APP.android, 'Android', 'app_android'], [APP.web, 'En el navegador', 'app_web']] },
        { t: 'Trigguift', p: 'Una pieza hecha a mano y un libro, para regalar.', ligas: [['/trigguift/', 'Ver Trigguift', 'familia_gift']] }],
      preguntas: [
        ['¿Qué me llega?', 'Un libro cada lunes y otro cada jueves, en tu correo. Cada uno trae su tarjeta (una idea del libro, en la voz de su autor), treinta segundos de una melodía que lo acompaña y un video. El lunes llega también la pregunta de la semana: tocas un color y te encuentra otro libro. Llega cerrado, y tú dices dónde abrirlo. Te toma un minuto, y el libro de papel hace el resto.'],
        ['¿Y por WhatsApp?', 'Con Completo y con Anual, cada lunes te preguntamos cómo llegas. Tocas un botón y te llega un libro para eso. En los 28 días gratis te mandamos el primero, si pones tu número.'],
        ['¿Qué pasa cuando terminan los 28 días?', 'El último día te avisamos por correo. Si eliges un plan, los libros siguen llegando. Si no, dejamos de escribirte. No te pedimos datos de pago para empezar, así que no hay nada que cancelar.'],
        ['¿Cómo lo dejo?', 'En un paso. Al final de cada correo está «Dejar de recibir estos correos», y en WhatsApp basta con escribir BAJA. Si ya pagas un plan, lo cancelas tú en <a href="' + MI_PLAN + '">Mi plan</a>.'],
        ['¿Triggui vende libros?', 'No. Triggui te da las ganas. Muchas veces el libro ya está en tu casa; si no, cada edición te dice dónde conseguirlo.']],
      final_h: 'Esta semana te encuentra un libro.', final_wa: 'O escribe «Quiero mi libro» a nuestro WhatsApp:',
      lema: 'Una señal para mejorar tu ánimo.'
    },
    en: {
      ...comun.en, titulo: 'Triggui · A signal to lift your mood',
      descripcion: 'Every Monday, a question. You tap a button and a book finds you. Thirty seconds that make you want to open it. Free for 28 days.',
      h1: 'A signal to lift your mood.', sub: 'Every Monday, a question. You tap a button and a book finds you. Thirty seconds that make you want to open it.',
      cta: 'I want my first book', cta_corto: 'I want my book', wa: 'Ask for it on WhatsApp', wa_texto: 'I want my book', bajo_cta: 'Free for 28 days, no payment details.',
      nav: [['#libros', 'Books', 'The ones that already arrived'], ['#espiral', 'Your Spiral', 'Where the ones you liked stay'], ['#planes', 'Plans', 'From $129 MXN a month'], ['/en/kids/', 'Kids', 'A story that opens a book'], ['/en/trigguift/', 'Trigguift', 'A handmade piece and a book']],
      demo: { barra: 'Business account', semana: 'Your book this week: ', abre: 'Open it here: ', mas: 'Read more', salida: 'Changes or a break? Write SETTINGS. To stop these messages, write STOP.', pie: 'Its card, its melody or its video: tap and it\'s here',
        pregunta: { hola: 'Hi! ', toca: 'Tap one and see which book finds you.', salida: 'Changes, a break or no more messages: write SETTINGS.', pie: 'A signal to lift your mood', cerrado: 'Here\'s your book.\n\n*Where should I open it?*', lugares: ['At the start', 'In the middle', 'Near the end'], toco: 'You got this page of ', manda: 'If it made you think of someone, send it to them.', abre: '📖 Open my book', de: '', ruta: 'en/', uno: ['One per Monday: today\'s is ', '.\n\nNext Monday, another question.'] },
        ayuda: 'This is this week\'s question. Tap a button: that is how it answers.', fin: 'That is how it arrives every Monday, with another question.', fin_cta: 'I want mine', abajo: 'Go to the latest message', escribe: 'typing…', escucha: '🎧 Listen', pausa: '⏸ Pause', ver: '🎬 Watch it', consigue: '📖 Open it', de: ', by ', min: ' min',
        libro: 'If you already have it, open it on any page and read one paragraph. If not, here it is.',
        sigue: { tarjeta: 'Do you feel like opening it?', melodia: 'What comes next?', video: 'Want some more?', libro: 'While you open it:' } },
      libros_h: 'The ones that already arrived', libros_p: 'Read one. It takes thirty seconds.', abrir: 'Open the book', oir: 'Play its melody', parar: 'Pause', portada: 'Cover of', edicion: 'Edition', antes: 'Previous', despues: 'Next',
      alta_h: 'Your first book arrives today', pasos: [['Today', 'Your first book, in your email. If you add your WhatsApp, it arrives there too.'], ['Every Monday and every Thursday', 'A new book, with its card, its melody and its video. On Monday, also the question of the week.'], ['On the last day', 'We let you know. If you choose a plan, they keep coming. If not, we stop writing to you and nothing is charged.']],
      wa_nota: 'If you add it, Triggui sends your first book there. Just that one.',
      espiral_h: 'Your Spiral', espiral_p: 'The books that lifted your mood stay there.', espiral_p2: 'When you like one, tap 😍 and it is saved with its card, its melody and its video. The day you need it, there it is.', espiral_a: 'Enter my Spiral',
      manifiesto: ['If the impulse comes from you, the book is already there.', 'If we spark the impulse, we give you the idea that makes you open it.', 'Two paths. One result: you open the book.'],
      incluye: { basico: ['One book every Monday in your email', 'Its card, its melody and its video', 'Your Spiral 🌀'], completo: ['Two books a week in your email, Monday and Thursday', '<b>Every Monday, on WhatsApp, a book for how you show up</b>', 'Its card, its melody and its video', 'Your Spiral 🌀'], anual: ['Everything in Complete for a year', '<b>Two months free:</b> pay for 10, get 12'] },
      otro: 'Is it to read with your kids? <a href="/en/kids/#planes">See the Kids plans</a>.',
      familia_h: 'Also in Triggui', familia: [
        { t: 'Triggui Kids', p: 'A story that opens a book. To read out loud with kids from 3 to 8.', ligas: [['/en/kids/', 'Meet Kids', 'familia_kids']] },
        { t: 'The app', p: 'It is free. The question of the week waits for you there: one tap and a book arrives, closed. Open it anywhere and see which page you get.', ligas: [[APP.iphone, 'iPhone', 'app_iphone'], [APP.android, 'Android', 'app_android'], [APP.web + '?lang=en', 'In your browser', 'app_web']] },
        { t: 'Trigguift', p: 'A handmade piece and a book, to give as a present.', ligas: [['/en/trigguift/', 'See Trigguift', 'familia_gift']] }],
      preguntas: [
        ['What do I get?', 'One book every Monday and another every Thursday, in your email. Each one brings its card (an idea from the book, in its author\'s voice), thirty seconds of a melody that goes with it and a video. Monday also brings the question of the week: tap a color and another book finds you. It arrives closed, and you say where to open it. It takes a minute, and the paper book does the rest.'],
        ['And on WhatsApp?', 'With Complete and with Annual, every Monday we ask how you are showing up. You tap a button and a book arrives for that. During the 28 free days we send you the first one, if you add your number.'],
        ['What happens when the 28 days end?', 'We email you on the last day. If you choose a plan, the books keep coming. If not, we stop writing to you. We do not ask for payment details to start, so there is nothing to cancel.'],
        ['How do I stop it?', 'In one step. Every email ends with "Stop these emails", and on WhatsApp you just write STOP. If you already pay for a plan, you cancel it yourself in <a href="' + MI_PLAN + '">My plan</a>.'],
        ['Does Triggui sell books?', 'No. Triggui gives you the urge. Often the book is already at home; if not, every edition tells you where to get it.']],
      final_h: 'This week, a book finds you.', final_wa: 'Or write "I want my book" to our WhatsApp:',
      lema: 'A signal to lift your mood.'
    }
  },
  kids: {
    es: {
      ...comun.es, titulo: 'Triggui Kids · Un cuento que abre un libro',
      descripcion: 'Cada lunes, una pregunta para hacerla en voz alta. Tocan un dibujo y los encuentra un cuento. Para leer con niños de 3 a 8 años. 28 días gratis.',
      h1: 'Un cuento que abre un libro.', sub: 'Cada lunes, una pregunta para hacerla en voz alta. Tocan un dibujo y los encuentra un cuento. Treinta segundos que dan ganas de abrir el libro de papel.',
      cta: 'Queremos el primer cuento', cta_corto: 'Queremos un cuento', wa: 'Pedirlo por WhatsApp', wa_texto: 'Queremos un cuento', bajo_cta: '28 días gratis, sin datos de pago.', chip: 'Para leer con niños de 3 a 8 años',
      nav: [['#cuentos', 'Cuentos', 'Los que ya llegaron'], ['#espiral', 'Su Espiral', 'Donde se quedan los que más les gustan'], ['#planes', 'Planes', 'Desde $129 al mes'], ['/', 'Para ti', 'Triggui para adultos'], ['/trigguift/', 'Trigguift', 'Una pieza hecha a mano y un libro']],
      demo: { barra: 'Cuenta de empresa', semana: 'Para leer con tus niños esta semana: ', abre: 'Ábranlo juntos aquí: ', mas: 'Leer más', salida: '¿Cambios o una pausa? Escribe AJUSTES. Para dejar estos mensajes, escribe BAJA.', pie: 'Su tarjeta o su melodía: toca y te llega',
        pregunta: { hola: '¡Hola! Pregúntalo en voz alta:\n\n', toca: 'Toquen uno y miren qué cuento los encuentra.', salida: 'Cambios, una pausa o ya no recibirlos: escribe AJUSTES.', pie: 'Un cuento que abre un libro', cerrado: 'Aquí está su cuento.\n\n*¿Dónde lo abrimos?*', lugares: ['Al principio', 'A la mitad', 'Casi al final'], toco: 'Les tocó esta página de ', manda: 'Si se acordaron de alguien, mándensela.', abre: '📖 Abrirlo juntos', de: 'kids/', ruta: '', uno: ['Uno por lunes: hoy los encontró ', '.\n\nEl próximo hay otra pregunta.'] },
        ayuda: 'Es la de esta semana. Toquen un botón: así les contesta.', fin: 'Así llega cada lunes, con otra pregunta.', fin_cta: 'Queremos el nuestro', abajo: 'Ir al último mensaje', escribe: 'escribiendo…', escucha: '🎧 Escucharla', pausa: '⏸ Pausa', ver: '🎬 Ver el video', consigue: '📖 Abrirlo', de: ', de ', min: ' min',
        libro: 'Si ya lo tienen, ábranlo en cualquier página y lean un párrafo en voz alta. Si todavía no, aquí lo consiguen.',
        sigue: { tarjeta: '¿Les dieron ganas de abrirlo?', melodia: '¿Con qué siguen?', video: '', libro: 'Mientras lo abren:' } },
      libros_h: 'Los que ya llegaron', libros_p: 'Lean uno en voz alta. Son treinta segundos.', abrir: 'Abrirlo juntos', oir: 'Oír su melodía', parar: 'Pausar', portada: 'Portada de', edicion: 'Edición', antes: 'Anteriores', despues: 'Siguientes',
      como_h: 'Así funciona', como: [['🗣️', 'Una pregunta, en voz alta', 'Cada lunes, con tres dibujos. No hace falta saber leer.'], ['👆', 'Tocan uno', 'Y los encuentra un cuento para leer juntos, en treinta segundos.'], ['📖', 'Les dan ganas de abrirlo', 'El de papel, el de verdad.']],
      cuidado_h: 'Cada libro, elegido con cuidado', cuidado: [['🎈', 'Para su edad', 'Libros para niñas y niños de 3 a 8 años.'], ['🔍', 'Revisados dos veces', 'Dos revisiones independientes, una solo para cuidar los temas delicados, y una aprobación final antes de salir.'], ['🛒', 'Que sí se consiguen', 'Solo libros que se venden en México.']],
      alta_h: 'Su primer cuento llega hoy', pasos: [['Hoy', 'Su primer cuento, en tu correo. Si pones tu WhatsApp, también les llega ahí.'], ['Cada lunes y cada jueves', 'Un libro nuevo, con su tarjeta y su melodía. El lunes, además, una pregunta para hacerla en voz alta.'], ['El último día', 'Te avisamos. Si eliges un plan, siguen llegando. Si no, dejamos de escribirte y no se te cobra nada.']],
      wa_nota: 'Si lo pones, Triggui te manda por ahí su primer cuento. Es uno solo.',
      espiral_h: 'La Espiral de tu familia', espiral_p: 'Ahí se quedan los cuentos que más les gustaron.', espiral_p2: 'Cuando uno les guste, toquen 😍 y se guarda con su tarjeta y su melodía, para volver a leerlo otra noche.', espiral_a: 'Entrar a nuestra Espiral',
      incluye: { basico: ['Un libro cada lunes en tu correo', 'Su tarjeta para leer en voz alta y su melodía', 'La Espiral de tu familia 🌀'], completo: ['Dos libros a la semana en tu correo, lunes y jueves', '<b>Cada lunes, por WhatsApp, un cuento para cómo llegan</b>', 'Su tarjeta para leer en voz alta y su melodía', 'La Espiral de tu familia 🌀'], anual: ['Todo lo de Completo por un año', '<b>Dos meses gratis:</b> pagas 10 y recibes 12'] },
      otro: 'Todo te llega de Kids. ¿Es para ti? <a href="/#planes">Ver los planes de Triggui</a>.',
      familia_h: 'También en Triggui', familia: [
        { t: 'La app de Kids', p: 'Es gratis y sin anuncios. Ahí los espera la pregunta de la semana: un toque y les llega un cuento cerrado. Ábranlo donde quieran y miren qué página les toca.', ligas: [[APP.iphone, 'iPhone', 'app_iphone'], [APP.android, 'Android', 'app_android'], [APP.kids, 'En el navegador', 'app_web']] },
        { t: 'Triggui, para ti', p: 'Una señal para mejorar tu ánimo. Un libro cada lunes y otro cada jueves.', ligas: [['/', 'Conocer Triggui', 'familia_adultos']] },
        { t: 'Trigguift', p: 'Una pieza hecha a mano y un libro, para regalar.', ligas: [['/trigguift/', 'Ver Trigguift', 'familia_gift']] }],
      preguntas: [
        ['¿Qué nos llega?', 'Un libro infantil cada lunes y otro cada jueves, en tu correo. Cada uno trae su tarjeta, un pedacito del cuento para leer en voz alta, y treinta segundos de una melodía que lo acompaña. El lunes llega también una pregunta con tres dibujos, para hacerla en voz alta: tocan uno y los encuentra otro cuento. Llega cerrado, para abrirlo donde quieran.'],
        ['¿Y por WhatsApp?', 'Con Completo y con Anual, cada lunes les llega una pregunta para hacerla en voz alta. Tocan un botón y les llega un cuento para eso. En los 28 días gratis les mandamos el primero, si pones tu número.'],
        ['¿Qué pasa cuando terminan los 28 días?', 'El último día te avisamos por correo. Si eliges un plan, los libros siguen llegando. Si no, dejamos de escribirte. No te pedimos datos de pago para empezar, así que no hay nada que cancelar.'],
        ['¿Cómo lo dejo?', 'En un paso. Al final de cada correo está «Dejar de recibir estos correos», y en WhatsApp basta con escribir BAJA. Si ya pagas un plan, lo cancelas tú en <a href="' + MI_PLAN + '">Mi plan</a>.'],
        ['¿Puedo recibir también los de adultos?', 'Cada correo recibe una de las dos: Triggui o Triggui Kids. Cambias de una a otra cuando quieras, con un toque, al final de cualquier correo.']],
      final_h: 'Hoy, un cuento. Mañana, un libro.', final_wa: 'O escribe «Queremos un cuento» a nuestro WhatsApp:',
      lema: 'Un cuento que abre un libro.'
    },
    en: {
      ...comun.en, titulo: 'Triggui Kids · A story that opens a book',
      descripcion: 'Every Monday, a question to ask out loud. They tap a drawing and a story finds you. To read with kids from 3 to 8. Free for 28 days.',
      h1: 'A story that opens a book.', sub: 'Every Monday, a question to ask out loud. They tap a drawing and a story finds you. Thirty seconds that make them want to open the paper book.',
      cta: 'We want our first story', cta_corto: 'We want a story', wa: 'Ask for it on WhatsApp', wa_texto: 'We want a story', bajo_cta: 'Free for 28 days, no payment details.', chip: 'To read with kids from 3 to 8',
      nav: [['#cuentos', 'Stories', 'The ones that already arrived'], ['#espiral', 'Your Spiral', 'Where the ones you like most stay'], ['#planes', 'Plans', 'From $129 MXN a month'], ['/en/', 'For you', 'Triggui for adults'], ['/en/trigguift/', 'Trigguift', 'A handmade piece and a book']],
      demo: { barra: 'Business account', semana: 'To read with your kids this week: ', abre: 'Open it together here: ', mas: 'Read more', salida: 'Changes or a break? Write SETTINGS. To stop these messages, write STOP.', pie: 'Its card or its melody: tap and it\'s here',
        pregunta: { hola: 'Hi! Ask it out loud:\n\n', toca: 'Tap one and see which story finds you.', salida: 'Changes, a break or no more messages: write SETTINGS.', pie: 'A story that opens a book', cerrado: 'Here\'s your story.\n\n*Where should we open it?*', lugares: ['At the start', 'In the middle', 'Near the end'], toco: 'You got this page of ', manda: 'If it made you think of someone, send it to them.', abre: '📖 Open it together', de: 'kids/', ruta: 'en/', uno: ['One per Monday: today\'s is ', '.\n\nNext Monday, another question.'] },
        ayuda: 'This is this week\'s question. Tap a button: that is how it answers.', fin: 'That is how it arrives every Monday, with another question.', fin_cta: 'We want ours', abajo: 'Go to the latest message', escribe: 'typing…', escucha: '🎧 Listen', pausa: '⏸ Pause', ver: '🎬 Watch it', consigue: '📖 Open it', de: ', by ', min: ' min',
        libro: 'If you already have it, open it on any page and read one paragraph out loud. If not, here it is.',
        sigue: { tarjeta: 'Do you feel like opening it together?', melodia: 'What comes next?', video: '', libro: 'While you open it:' } },
      libros_h: 'The ones that already arrived', libros_p: 'Read one out loud. It takes thirty seconds.', abrir: 'Open it together', oir: 'Play its melody', parar: 'Pause', portada: 'Cover of', edicion: 'Edition', antes: 'Previous', despues: 'Next',
      como_h: 'How it works', como: [['🗣️', 'A question, out loud', 'Every Monday, with three drawings. No reading needed.'], ['👆', 'They tap one', 'And a story finds you, to read together in thirty seconds.'], ['📖', 'They want to open it', 'The paper one, the real one.']],
      cuidado_h: 'Every book, chosen with care', cuidado: [['🎈', 'Right for their age', 'Books for girls and boys from 3 to 8.'], ['🔍', 'Reviewed twice', 'Two independent reviews, one of them only for delicate topics, and a final approval before it goes out.'], ['🛒', 'You can actually get them', 'Only books on sale in Mexico.']],
      alta_h: 'Their first story arrives today', pasos: [['Today', 'Their first story, in your email. If you add your WhatsApp, it arrives there too.'], ['Every Monday and every Thursday', 'A new book, with its card and its melody. On Monday, also a question to ask out loud.'], ['On the last day', 'We let you know. If you choose a plan, they keep coming. If not, we stop writing to you and nothing is charged.']],
      wa_nota: 'If you add it, Triggui sends their first story there. Just that one.',
      espiral_h: 'Your family\'s Spiral', espiral_p: 'The stories you liked most stay there.', espiral_p2: 'When you like one, tap 😍 and it is saved with its card and its melody, to read it again another night.', espiral_a: 'Enter our Spiral',
      incluye: { basico: ['One book every Monday in your email', 'Its card to read out loud and its melody', 'Your family\'s Spiral 🌀'], completo: ['Two books a week in your email, Monday and Thursday', '<b>Every Monday, on WhatsApp, a story for how you show up</b>', 'Its card to read out loud and its melody', 'Your family\'s Spiral 🌀'], anual: ['Everything in Complete for a year', '<b>Two months free:</b> pay for 10, get 12'] },
      otro: 'Everything you get is from Kids. Is it for you? <a href="/en/#planes">See the Triggui plans</a>.',
      familia_h: 'Also in Triggui', familia: [
        { t: 'The Kids app', p: 'It is free, with no ads. The question of the week waits for you there: one tap and a story arrives, closed. Open it anywhere and see which page you get.', ligas: [[APP.iphone, 'iPhone', 'app_iphone'], [APP.android, 'Android', 'app_android'], [APP.kids + '?lang=en', 'In your browser', 'app_web']] },
        { t: 'Triggui, for you', p: 'A signal to lift your mood. One book every Monday and another every Thursday.', ligas: [['/en/', 'Meet Triggui', 'familia_adultos']] },
        { t: 'Trigguift', p: 'A handmade piece and a book, to give as a present.', ligas: [['/en/trigguift/', 'See Trigguift', 'familia_gift']] }],
      preguntas: [
        ['What do we get?', 'One children\'s book every Monday and another every Thursday, in your email. Each one brings its card, a little piece of the story to read out loud, and thirty seconds of a melody that goes with it. Monday also brings a question with three drawings, to ask out loud: tap one and another story finds you. It arrives closed, to open anywhere you like.'],
        ['And on WhatsApp?', 'With Complete and with Annual, every Monday you get a question to ask out loud. You tap a button and a story arrives for that. During the 28 free days we send you the first one, if you add your number.'],
        ['What happens when the 28 days end?', 'We email you on the last day. If you choose a plan, the books keep coming. If not, we stop writing to you. We do not ask for payment details to start, so there is nothing to cancel.'],
        ['How do I stop it?', 'In one step. Every email ends with "Stop these emails", and on WhatsApp you just write STOP. If you already pay for a plan, you cancel it yourself in <a href="' + MI_PLAN + '">My plan</a>.'],
        ['Can I get the ones for adults too?', 'Each email address gets one of the two: Triggui or Triggui Kids. Switch between them whenever you like, with one tap, at the end of any email.']],
      final_h: 'Today, a story. Tomorrow, a book.', final_wa: 'Or write "We want a story" to our WhatsApp:',
      lema: 'A story that opens a book.'
    }
  }
};
