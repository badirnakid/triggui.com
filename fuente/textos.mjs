/* ✍️ Las palabras del sitio: la portada y Kids, en español y en inglés. Una sola copia.
 * La voz es la de «La voz de Triggui» (Cerebro, temas/triggui/documentos/2026-12-22_la-voz-de-triggui.md): lo que se dice aquí se
 * dice igual en el correo, en WhatsApp, en la app y en Stripe. Los planes salen de PLANES y de ningún otro lado.
 * Después de cambiar algo: node scripts/construye.mjs, y las pruebas. */

export const WHATSAPP = { liga: 'https://wa.me/5215532394017', es: '55 3239 4017', en: '+52 55 3239 4017' };
export const MI_PLAN = 'https://billing.stripe.com/p/login/fZueVf0Jg5UgeCQ8n324000';
export const APP = { web: 'https://app.triggui.com/', kids: 'https://app.triggui.com/kids/', iphone: 'https://apps.apple.com/mx/app/triggui/id6752839016', android: 'https://play.google.com/store/apps/details?id=com.triggui.app', espiral: 'https://app.triggui.com/espiral/' };   // abre sin clave: los libros de ese teléfono. La de la familia lleva «?de=kids» (suEspiral, en plantilla.mjs)
/* Los lugares oficiales de Triggui, para que Google sepa cuáles son los suyos. */
export const REDES = ['https://www.instagram.com/triggui/', 'https://www.facebook.com/Triggui/', 'https://www.linkedin.com/company/triggui/', 'https://www.tiktok.com/@triggui.com', 'https://www.youtube.com/@triggui', 'https://x.com/triggui_', 'https://whatsapp.com/channel/0029VaNfxwD8V0toevWrb00y', APP.iphone, APP.android];

/* 💳 La página de pago con la marca de Triggui (/api/pagar). Prendida el 22 de diciembre de 2026, con la clave que puso Badir en Vercel
 * (STRIPE_PAGO_CLAVE). Si la función falla o tarda, el botón se va a la liga de pago de siempre; con false, los botones ni le preguntan. */
export const PAGO_PROPIO = true;

/* El plan lo decide el importe (Stripe y el Apps Script); aquí solo se dicen su nombre, su precio y su liga. */
/* usd: lo que ve en dólares quien paga desde Estados Unidos, redondeado; Stripe le enseña su moneda y el número exacto (30 de diciembre de 2026: 6.69, 7.73 y 77.3). Si el peso se mueve más de 5 %, se revisa. */
export const PLANES = [
  { id: 'basico', evento: 'mensual_basico', valor: 129, precio: '$129', usd: 7, liga: 'https://buy.stripe.com/7sYeVfgIebeAbqEdHn24007' },
  { id: 'completo', evento: 'mensual', valor: 149, precio: '$149', usd: 8, liga: 'https://buy.stripe.com/8x2dRb4Zw6YkcuIbzf24003' },
  { id: 'anual', evento: 'anual', valor: 1490, precio: '$1,490', usd: 77, liga: 'https://buy.stripe.com/00w7sN2Ro96s0M0fPv24004' }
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
    pie: { triggui: 'Triggui', libros: 'Los libros', cuentos: 'Los cuentos', planes: 'Planes', espiral: 'Tu Espiral', kids: 'Triggui Kids', adultos: 'Triggui para ti', gift: 'Trigguift', cuenta: 'Tu cuenta', mi_plan: 'Mi plan', app: 'La app', calendario: 'En tu calendario', firma: 'En tu firma de correo',
      contacto: 'Contacto', privacidad: 'Privacidad', terminos: 'Términos', casa: 'Triggui es de', y: 'como' }
  },
  en: {
    menu: 'Open menu', cierra: 'Close menu', idioma: 'Language',
    nombre: 'Your name', correo: 'Your email', pais: 'Country', tel: 'Your WhatsApp (optional)', trampa: 'Leave empty',
    letra: 'Free for 28 days, no payment details. By sending it you accept the <a href="/en/privacy">privacy notice</a>.',
    planes_h: 'Choose your plan', planes_p: 'Start with 28 days free. Then, whichever you prefer. You pay in your own currency.', mas: 'Most chosen', mes: 'MXN a month', anio: 'MXN a year',
    ahorro: '<s>$1,788</s> You save $298', stripe: 'You pay on Stripe\'s secure page, to Trestme, the company behind Triggui. Cancel whenever you like in <a href="' + MI_PLAN + '">My plan</a>.',
    basico: 'Basic', completo: 'Complete', anual: 'Annual', elegir: 'Choose ',
    preguntas_h: 'Questions', iphone: 'iPhone', android: 'Android', navegador: 'In your browser',
    pie: { triggui: 'Triggui', libros: 'The books', cuentos: 'The stories', planes: 'Plans', espiral: 'Your Spiral', kids: 'Triggui Kids', adultos: 'Triggui for you', gift: 'Trigguift', cuenta: 'Your account', mi_plan: 'My plan', app: 'The app', calendario: 'In your calendar', firma: 'In your email signature',
      contacto: 'Contact', privacidad: 'Privacy', terminos: 'Terms', casa: 'Triggui is made by', y: 'like' }
  }
};

export const TEXTOS = {
  adultos: {
    es: {
      ...comun.es, titulo: 'Triggui · Una señal para mejorar tu ánimo',
      descripcion: 'Cada lunes, Triggui te abre un libro. Pasas la página, y al final sale cuál es. Treinta segundos que dan ganas de leerlo. 28 días gratis.',
      h1: 'Una señal para mejorar tu ánimo.', sub: 'Cada lunes, Triggui te abre un libro. Pasas la página, y al final sale cuál es. Treinta segundos que dan ganas de leerlo.',
      cta: 'Quiero mi primer libro', cta_corto: 'Quiero mi libro', wa: 'Pedirlo por WhatsApp', wa_texto: 'Quiero mi libro', bajo_cta: '28 días gratis, sin datos de pago.',
      nav: [['#libros', 'Libros', 'Los que ya llegaron'], ['#espiral', 'Tu Espiral', 'Donde se quedan los que te gustaron'], ['#planes', 'Planes', 'Desde $129 al mes'], ['/kids/', 'Kids', 'Un cuento que abre un libro'], ['/trigguift/', 'Trigguift', 'Una pieza hecha a mano y un libro']],
      demo: { barra: 'Cuenta de empresa', escribe: 'escribiendo…', dice: 'Te abrí un libro.', boton: 'Pasa la página', pie: 'Cambios, una pausa o ya no recibirlos: escribe AJUSTES.', mas: '',
        rollo: 'Las páginas del libro. Con las flechas las pasas.', cierra: 'Cerrar el libro', otro: 'Otro libro', nota: 'Lo cuenta Triggui, con sus palabras.',
        ayuda: 'Toca «Pasa la página».', fin: 'Así llega cada lunes, con otro libro.', fin_cta: 'Quiero el mío' },
      libros_h: 'Los que ya llegaron', libros_p: 'Lee uno. Son treinta segundos.', abrir: 'Abrir el libro', oir: 'Oír su melodía', parar: 'Pausar', portada: 'Portada de', edicion: 'Edición', antes: 'Anteriores', despues: 'Siguientes',
      alta_h: 'Tu primer libro llega hoy', pasos: [['Hoy', 'Tu primer libro, en tu correo. Si pones tu WhatsApp, también te llega ahí.'], ['Cada lunes y cada jueves', 'Un libro nuevo, ya abierto. Pasas la página y sigue: su portada, su tarjeta, su melodía y su video.'], ['El último día', 'Te avisamos. Si eliges un plan, siguen llegando. Si no, dejamos de escribirte y no se te cobra nada.']],
      wa_nota: 'Si lo pones, Triggui te manda por ahí tu primer libro. Es uno solo.',
      espiral_h: 'Tu Espiral', espiral_p: 'Ahí se quedan los libros que mejoraron tu ánimo.', espiral_p2: 'Cuando uno te guste, toca 😍 y se guarda con su tarjeta, su melodía y su video. El día que lo necesites, ahí está.', espiral_a: 'Entrar a mi Espiral', espiral_menu: 'Los libros que has abierto', espiral_pie: 'Mi Espiral',
      manifiesto: ['Si el impulso nace de ti, el libro ya está ahí.', 'Si el impulso lo generamos nosotros, te damos la idea que te hace abrirlo.', 'Dos caminos. Un resultado: abres el libro.'],
      incluye: { basico: ['Un libro cada lunes en tu correo', 'Su tarjeta, su melodía y su video', 'Tu Espiral 🌀, en cualquier teléfono'], completo: ['Dos libros a la semana en tu correo, lunes y jueves', '<b>Cada lunes, por WhatsApp, otro libro ya abierto</b>', 'Su tarjeta, su melodía y su video', 'Tu Espiral 🌀, en cualquier teléfono'], anual: ['Todo lo de Completo por un año', '<b>Dos meses gratis:</b> pagas 10 y recibes 12'] },
      otro: '¿Es para leer con tus niños? <a href="/kids/#planes">Ver los planes de Kids</a>.',
      familia_h: 'También en Triggui', familia: [
        { t: 'Triggui Kids', p: 'Un cuento que abre un libro. Para leer en voz alta con niños de 3 a 8 años.', ligas: [['/kids/', 'Conocer Kids', 'familia_kids']] },
        { t: 'La app', p: 'Es gratis. Un toque y se abre un libro: pasas sus páginas y al final sale cuál es. Los que abres se quedan en tu librero.', ligas: [[APP.iphone, 'iPhone', 'app_iphone'], [APP.android, 'Android', 'app_android'], [APP.web, 'En el navegador', 'app_web']] },
        { t: 'Trigguift', p: 'Una pieza hecha a mano y un libro, para regalar.', ligas: [['/trigguift/', 'Ver Trigguift', 'familia_gift']] }],
      preguntas: [
        ['¿Qué me llega?', 'Un libro cada lunes y otro cada jueves, en tu correo. Llega ya abierto: pasas la página y sigue. Trae su tarjeta (una idea del libro, en la voz de su autor), treinta segundos de una melodía que lo acompaña y un video. Te toma un minuto, y el libro de papel hace el resto.'],
        ['¿Y por WhatsApp?', 'Con Completo y con Anual, cada lunes te abrimos otro libro por ahí. Llega una de sus páginas; tocas el botón, las demás se pasan con el dedo y al final sale cuál es. En los 28 días gratis te mandamos el primero, si pones tu número. En Estados Unidos todavía no: ahí te llega por correo.'],
        ['¿Qué pasa cuando terminan los 28 días?', 'El último día te avisamos por correo. Si eliges un plan, los libros siguen llegando. Si no, dejamos de escribirte. No te pedimos datos de pago para empezar, así que no hay nada que cancelar.'],
        ['¿Cómo lo dejo?', 'En un paso. Al final de cada correo está «Dejar de recibir estos correos», y en WhatsApp basta con escribir BAJA. Si ya pagas un plan, lo cancelas tú en <a href="' + MI_PLAN + '">Mi plan</a>.'],
        ['¿Triggui vende libros?', 'No. Triggui te da las ganas. Muchas veces el libro ya está en tu casa; si no, cada edición te dice dónde conseguirlo.']],
      final_h: 'Esta semana, Triggui te abre un libro.', final_wa: 'O escribe «Quiero mi libro» a nuestro WhatsApp:',
      lema: 'Una señal para mejorar tu ánimo.'
    },
    en: {
      ...comun.en, titulo: 'Triggui · A signal to lift your mood',
      descripcion: 'Every Monday, Triggui opens a book for you. You turn the page, and at the end you find out which one it is. Thirty seconds that make you want to read it. Free for 28 days.',
      h1: 'A signal to lift your mood.', sub: 'Every Monday, Triggui opens a book for you. You turn the page, and at the end you find out which one it is. Thirty seconds that make you want to read it.',
      cta: 'I want my first book', cta_corto: 'I want my book', wa: 'Ask for it on WhatsApp', wa_texto: 'I want my book', bajo_cta: 'Free for 28 days, no payment details.',
      nav: [['#libros', 'Books', 'The ones that already arrived'], ['#espiral', 'Your Spiral', 'Where the ones you liked stay'], ['#planes', 'Plans', 'From $129 MXN a month'], ['/en/kids/', 'Kids', 'A story that opens a book'], ['/en/trigguift/', 'Trigguift', 'A handmade piece and a book']],
      demo: { barra: 'Business account', escribe: 'typing…', dice: 'I opened a book for you.', boton: 'Turn the page', pie: 'Changes, a break or no more messages: write SETTINGS.', mas: '&amp;i=en',
        rollo: 'The pages of the book. Use the arrow keys to turn them.', cierra: 'Close the book', otro: 'Another book', nota: 'Triggui tells it in its own words.',
        ayuda: 'Tap "Turn the page".', fin: 'That is how it arrives every Monday, with another book.', fin_cta: 'I want mine' },
      libros_h: 'The ones that already arrived', libros_p: 'Read one. It takes thirty seconds.', abrir: 'Open the book', oir: 'Play its melody', parar: 'Pause', portada: 'Cover of', edicion: 'Edition', antes: 'Previous', despues: 'Next',
      alta_h: 'Your first book arrives today', pasos: [['Today', 'Your first book, in your email. If you add your WhatsApp, it arrives there too.'], ['Every Monday and every Thursday', 'A new book, already open. Turn the page and it goes on: its cover, its card, its melody and its video.'], ['On the last day', 'We let you know. If you choose a plan, they keep coming. If not, we stop writing to you and nothing is charged.']],
      wa_nota: 'If you add it, Triggui sends your first book there. Just that one.',
      espiral_h: 'Your Spiral', espiral_p: 'The books that lifted your mood stay there.', espiral_p2: 'When you like one, tap 😍 and it is saved with its card, its melody and its video. The day you need it, there it is.', espiral_a: 'Enter my Spiral', espiral_menu: 'The books you have opened', espiral_pie: 'My Spiral',
      manifiesto: ['If the impulse comes from you, the book is already there.', 'If we spark the impulse, we give you the idea that makes you open it.', 'Two paths. One result: you open the book.'],
      incluye: { basico: ['One book every Monday in your email', 'Its card, its melody and its video', 'Your Spiral 🌀, on any phone'], completo: ['Two books a week in your email, Monday and Thursday', '<b>Every Monday, on WhatsApp, another book, already open</b> (not yet in the US)', 'Its card, its melody and its video', 'Your Spiral 🌀, on any phone'], anual: ['Everything in Complete for a year', '<b>Two months free:</b> pay for 10, get 12'] },
      otro: 'Is it to read with your kids? <a href="/en/kids/#planes">See the Kids plans</a>.',
      familia_h: 'Also in Triggui', familia: [
        { t: 'Triggui Kids', p: 'A story that opens a book. To read out loud with kids from 3 to 8.', ligas: [['/en/kids/', 'Meet Kids', 'familia_kids']] },
        { t: 'The app', p: 'It is free. One tap and a book opens: you turn its pages, and at the end you find out which one it is. The ones you open stay on your bookshelf.', ligas: [[APP.iphone, 'iPhone', 'app_iphone'], [APP.android, 'Android', 'app_android'], [APP.web + '?lang=en', 'In your browser', 'app_web']] },
        { t: 'Trigguift', p: 'A handmade piece and a book, to give as a present.', ligas: [['/en/trigguift/', 'See Trigguift', 'familia_gift']] }],
      preguntas: [
        ['What do I get?', 'One book every Monday and another every Thursday, in your email. It arrives already open: turn the page and it goes on. It brings its card (an idea from the book, in its author\'s voice), thirty seconds of a melody that goes with it and a video. It takes a minute, and the paper book does the rest.'],
        ['And on WhatsApp?', 'With Complete and with Annual, every Monday we open another book for you there. One of its pages arrives; you tap the button, turn the rest with your finger, and at the end you find out which one it is. During the 28 free days we send you the first one, if you add your number. Not in the United States yet: there, it comes by email.'],
        ['What happens when the 28 days end?', 'We email you on the last day. If you choose a plan, the books keep coming. If not, we stop writing to you. We do not ask for payment details to start, so there is nothing to cancel.'],
        ['How do I stop it?', 'In one step. Every email ends with "Stop these emails", and on WhatsApp you just write STOP. If you already pay for a plan, you cancel it yourself in <a href="' + MI_PLAN + '">My plan</a>.'],
        ['Does Triggui sell books?', 'No. Triggui gives you the urge. Often the book is already at home; if not, every edition tells you where to get it.']],
      final_h: 'This week, Triggui opens a book for you.', final_wa: 'Or write "I want my book" to our WhatsApp:',
      lema: 'A signal to lift your mood.'
    }
  },
  kids: {
    es: {
      ...comun.es, titulo: 'Triggui Kids · Un cuento que abre un libro',
      descripcion: 'Cada lunes, Triggui les abre un cuento. Pasan la página, y al final sale cuál es. Para leer en voz alta con niños de 3 a 8 años. 28 días gratis.',
      h1: 'Un cuento que abre un libro.', sub: 'Cada lunes, Triggui les abre un cuento. Lo leen en voz alta, pasan la página y al final adivinan cuál es. Treinta segundos que dan ganas de abrir el libro de papel.',
      cta: 'Queremos el primer cuento', cta_corto: 'Queremos un cuento', wa: 'Pedirlo por WhatsApp', wa_texto: 'Queremos un cuento', bajo_cta: '28 días gratis, sin datos de pago.', chip: 'Para leer con niños de 3 a 8 años',
      nav: [['#cuentos', 'Cuentos', 'Los que ya llegaron'], ['#espiral', 'Su Espiral', 'Donde se quedan los que más les gustan'], ['#planes', 'Planes', 'Desde $129 al mes'], ['/', 'Para ti', 'Triggui para adultos'], ['/trigguift/', 'Trigguift', 'Una pieza hecha a mano y un libro']],
      demo: { barra: 'Cuenta de empresa', escribe: 'escribiendo…', dice: 'Te abrí un cuento.', boton: 'Pasa la página', pie: 'Cambios, una pausa o ya no recibirlos: escribe AJUSTES.', mas: '&amp;k=1',
        rollo: 'Las páginas del cuento. Con las flechas las pasas.', cierra: 'Cerrar el cuento', otro: 'Otro cuento', nota: 'Lo cuenta Triggui, con sus palabras.',
        ayuda: 'Toquen «Pasa la página».', fin: 'Así llega cada lunes, con otro cuento.', fin_cta: 'Queremos el nuestro' },
      libros_h: 'Los que ya llegaron', libros_p: 'Lean uno en voz alta. Son treinta segundos.', abrir: 'Abrirlo juntos', oir: 'Oír su melodía', parar: 'Pausar', portada: 'Portada de', edicion: 'Edición', antes: 'Anteriores', despues: 'Siguientes',
      como_h: 'Así funciona', como: [['📖', 'Llega ya abierto', 'Cada lunes, la primera página de un cuento.'], ['🗣️', 'Se lee en voz alta', 'Una línea por página, con su dibujo. Son treinta segundos.'], ['✨', 'Al final sale cuál es', 'Y dan ganas de abrir el de papel, el de verdad.']],
      cuidado_h: 'Cada libro, elegido con cuidado', cuidado: [['🎈', 'Para su edad', 'Libros para niñas y niños de 3 a 8 años.'], ['🔍', 'Revisados dos veces', 'Dos revisiones independientes, una solo para cuidar los temas delicados, y una aprobación final antes de salir.'], ['🛒', 'Que sí se consiguen', 'Solo libros que se venden en México.']],
      alta_h: 'Su primer cuento llega hoy', pasos: [['Hoy', 'Su primer cuento, en tu correo. Si pones tu WhatsApp, también les llega ahí.'], ['Cada lunes y cada jueves', 'Un cuento nuevo, ya abierto. Pasan la página y sigue: su portada, su tarjeta y su melodía.'], ['El último día', 'Te avisamos. Si eliges un plan, siguen llegando. Si no, dejamos de escribirte y no se te cobra nada.']],
      wa_nota: 'Si lo pones, Triggui te manda por ahí su primer cuento. Es uno solo.',
      espiral_h: 'La Espiral de tu familia', espiral_p: 'Ahí se quedan los cuentos que más les gustaron.', espiral_p2: 'Cuando uno les guste, toquen 😍 y se guarda con su tarjeta y su melodía, para volver a leerlo otra noche.', espiral_a: 'Entrar a nuestra Espiral', espiral_menu: 'Los cuentos que han abierto', espiral_pie: 'Nuestra Espiral',
      incluye: { basico: ['Un cuento cada lunes en tu correo', 'Su tarjeta para leer en voz alta y su melodía', 'La Espiral de tu familia 🌀, en cualquier teléfono'], completo: ['Dos cuentos a la semana en tu correo, lunes y jueves', '<b>Cada lunes, por WhatsApp, otro cuento ya abierto</b>', 'Su tarjeta para leer en voz alta y su melodía', 'La Espiral de tu familia 🌀, en cualquier teléfono'], anual: ['Todo lo de Completo por un año', '<b>Dos meses gratis:</b> pagas 10 y recibes 12'] },
      otro: 'Todo te llega de Kids. ¿Es para ti? <a href="/#planes">Ver los planes de Triggui</a>.',
      familia_h: 'También en Triggui', familia: [
        { t: 'La app de Kids', p: 'Es gratis y sin anuncios. Un toque y se abre un cuento: pasan sus páginas y al final sale cuál es. Los que abren se quedan en su librero.', ligas: [[APP.iphone, 'iPhone', 'app_iphone'], [APP.android, 'Android', 'app_android'], [APP.kids, 'En el navegador', 'app_web']] },
        { t: 'Triggui, para ti', p: 'Una señal para mejorar tu ánimo. Un libro cada lunes y otro cada jueves.', ligas: [['/', 'Conocer Triggui', 'familia_adultos']] },
        { t: 'Trigguift', p: 'Una pieza hecha a mano y un libro, para regalar.', ligas: [['/trigguift/', 'Ver Trigguift', 'familia_gift']] }],
      preguntas: [
        ['¿Qué nos llega?', 'Un libro infantil cada lunes y otro cada jueves, en tu correo. Llega ya abierto: pasan la página y sigue. Trae su tarjeta, un pedacito del cuento para leer en voz alta, y treinta segundos de una melodía que lo acompaña.'],
        ['¿Y por WhatsApp?', 'Con Completo y con Anual, cada lunes les abrimos otro cuento por ahí. Llega una de sus páginas; tocan el botón, las demás se pasan con el dedo y al final sale cuál es. En los 28 días gratis les mandamos el primero, si pones tu número. En Estados Unidos todavía no: ahí les llega por correo.'],
        ['¿Qué pasa cuando terminan los 28 días?', 'El último día te avisamos por correo. Si eliges un plan, los libros siguen llegando. Si no, dejamos de escribirte. No te pedimos datos de pago para empezar, así que no hay nada que cancelar.'],
        ['¿Cómo lo dejo?', 'En un paso. Al final de cada correo está «Dejar de recibir estos correos», y en WhatsApp basta con escribir BAJA. Si ya pagas un plan, lo cancelas tú en <a href="' + MI_PLAN + '">Mi plan</a>.'],
        ['¿Puedo recibir también los de adultos?', 'Cada correo recibe una de las dos: Triggui o Triggui Kids. Cambias de una a otra cuando quieras, con un toque, al final de cualquier correo.']],
      final_h: 'Hoy, un cuento. Mañana, un libro.', final_wa: 'O escribe «Queremos un cuento» a nuestro WhatsApp:',
      lema: 'Un cuento que abre un libro.'
    },
    en: {
      ...comun.en, titulo: 'Triggui Kids · A story that opens a book',
      descripcion: 'Every Monday, Triggui opens a story for you. You turn the page, and at the end you find out which one it is. To read out loud with kids from 3 to 8. Free for 28 days.',
      h1: 'A story that opens a book.', sub: 'Every Monday, Triggui opens a story for you. You read it out loud, turn the page, and at the end they guess which one it is. Thirty seconds that make them want to open the paper book.',
      cta: 'We want our first story', cta_corto: 'We want a story', wa: 'Ask for it on WhatsApp', wa_texto: 'We want a story', bajo_cta: 'Free for 28 days, no payment details.', chip: 'To read with kids from 3 to 8',
      nav: [['#cuentos', 'Stories', 'The ones that already arrived'], ['#espiral', 'Your Spiral', 'Where the ones you like most stay'], ['#planes', 'Plans', 'From $129 MXN a month'], ['/en/', 'For you', 'Triggui for adults'], ['/en/trigguift/', 'Trigguift', 'A handmade piece and a book']],
      demo: { barra: 'Business account', escribe: 'typing…', dice: 'I opened a story for you.', boton: 'Turn the page', pie: 'Changes, a break or no more messages: write SETTINGS.', mas: '&amp;i=en&amp;k=1',
        rollo: 'The pages of the story. Use the arrow keys to turn them.', cierra: 'Close the story', otro: 'Another story', nota: 'Triggui tells it in its own words.',
        ayuda: 'Tap "Turn the page".', fin: 'That is how it arrives every Monday, with another story.', fin_cta: 'We want ours' },
      libros_h: 'The ones that already arrived', libros_p: 'Read one out loud. It takes thirty seconds.', abrir: 'Open it together', oir: 'Play its melody', parar: 'Pause', portada: 'Cover of', edicion: 'Edition', antes: 'Previous', despues: 'Next',
      como_h: 'How it works', como: [['📖', 'It arrives already open', 'Every Monday, the first page of a story.'], ['🗣️', 'You read it out loud', 'One line per page, with its drawing. It takes thirty seconds.'], ['✨', 'At the end you find out which one it is', 'And they want to open the paper one, the real one.']],
      cuidado_h: 'Every book, chosen with care', cuidado: [['🎈', 'Right for their age', 'Books for girls and boys from 3 to 8.'], ['🔍', 'Reviewed twice', 'Two independent reviews, one of them only for delicate topics, and a final approval before it goes out.'], ['🛒', 'You can actually get them', 'Only books on sale in Mexico.']],
      alta_h: 'Their first story arrives today', pasos: [['Today', 'Their first story, in your email. If you add your WhatsApp, it arrives there too.'], ['Every Monday and every Thursday', 'A new story, already open. Turn the page and it goes on: its cover, its card and its melody.'], ['On the last day', 'We let you know. If you choose a plan, they keep coming. If not, we stop writing to you and nothing is charged.']],
      wa_nota: 'If you add it, Triggui sends their first story there. Just that one.',
      espiral_h: 'Your family\'s Spiral', espiral_p: 'The stories you liked most stay there.', espiral_p2: 'When you like one, tap 😍 and it is saved with its card and its melody, to read it again another night.', espiral_a: 'Enter our Spiral', espiral_menu: 'The stories you have opened', espiral_pie: 'Our Spiral',
      incluye: { basico: ['One story every Monday in your email', 'Its card to read out loud and its melody', 'Your family\'s Spiral 🌀, on any phone'], completo: ['Two stories a week in your email, Monday and Thursday', '<b>Every Monday, on WhatsApp, another story, already open</b> (not yet in the US)', 'Its card to read out loud and its melody', 'Your family\'s Spiral 🌀, on any phone'], anual: ['Everything in Complete for a year', '<b>Two months free:</b> pay for 10, get 12'] },
      otro: 'Everything you get is from Kids. Is it for you? <a href="/en/#planes">See the Triggui plans</a>.',
      familia_h: 'Also in Triggui', familia: [
        { t: 'The Kids app', p: 'It is free, with no ads. One tap and a story opens: you turn its pages, and at the end you find out which one it is. The ones you open stay on your bookshelf.', ligas: [[APP.iphone, 'iPhone', 'app_iphone'], [APP.android, 'Android', 'app_android'], [APP.kids + '?lang=en', 'In your browser', 'app_web']] },
        { t: 'Triggui, for you', p: 'A signal to lift your mood. One book every Monday and another every Thursday.', ligas: [['/en/', 'Meet Triggui', 'familia_adultos']] },
        { t: 'Trigguift', p: 'A handmade piece and a book, to give as a present.', ligas: [['/en/trigguift/', 'See Trigguift', 'familia_gift']] }],
      preguntas: [
        ['What do we get?', 'One children\'s book every Monday and another every Thursday, in your email. It arrives already open: turn the page and it goes on. It brings its card, a little piece of the story to read out loud, and thirty seconds of a melody that goes with it.'],
        ['And on WhatsApp?', 'With Complete and with Annual, every Monday we open another story for you there. One of its pages arrives; you tap the button, turn the rest with your finger, and at the end you find out which one it is. During the 28 free days we send you the first one, if you add your number. Not in the United States yet: there, it comes by email.'],
        ['What happens when the 28 days end?', 'We email you on the last day. If you choose a plan, the books keep coming. If not, we stop writing to you. We do not ask for payment details to start, so there is nothing to cancel.'],
        ['How do I stop it?', 'In one step. Every email ends with "Stop these emails", and on WhatsApp you just write STOP. If you already pay for a plan, you cancel it yourself in <a href="' + MI_PLAN + '">My plan</a>.'],
        ['Can I get the ones for adults too?', 'Each email address gets one of the two: Triggui or Triggui Kids. Switch between them whenever you like, with one tap, at the end of any email.']],
      final_h: 'Today, a story. Tomorrow, a book.', final_wa: 'Or write "We want a story" to our WhatsApp:',
      lema: 'A story that opens a book.'
    }
  }
};
