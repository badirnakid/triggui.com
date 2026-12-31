// 🗝️ Una palabra por libro, para las ligas que se mandan a mano (C1115): triggui.com/l/roca abre un libro en su primera página. La palabra sale en esa página, así que la liga dice con qué
// empieza y no cuál es. Son 59, escogidos a mano, con una primera página que se entiende sola. Las cuida scripts/prueba-palabras.mjs contra los libros de triggui-app.
export const PALABRAS = {
  roca: 'el-obstaculo-es-el-camino', cuchara: '101-experiencias-de-filosofia-cotidiana',
  platano: 'sapiens-de-animales-a-dioses', gato: 'el-poder-del-ahora',
  galleta: 'el-poder-de-los-habitos', mesa: 'simplify-how-the-best-businesses-in-the-world-succeed',
  mariposas: 'la-vida-secreta-del-cerebro', cohete: 'el-libro-de-elon',
  veinte: 'how-to-really-use-linkedin', sandwich: 'contagioso',
  pan: 'the-only-book-you-will-ever-need-on-branding', sandia: 'vendele-a-la-mente-no-a-la-gente',
  jazz: 'el-secreto-de-la-negociacion-como-improvisar-acuerdos-en-un-mundo-caotico', leche: 'suscritos',
  abejas: 'el-sistema-clockwork', gorriones: 'superintelligence',
  imprenta: 'la-ola-que-viene', avion: 'el-efecto-checklist',
  boton: 'las-leyes-de-la-simplicidad', partido: 'excelencia-interior',
  alberca: 'beneath-the-surface', cancha: 'rafa',
  pizarron: 'en-la-cabeza-de-steve-jobs-la-mente-detras-de-apple', letras: 'los-secretos-de-steve-jobs',
  musica: 'que-buen-consejo', brujula: 'einstein-his-life-and-universe',
  sushi: 'lecciones-de-liderazgo-creativo', cuento: 'la-lentitud-como-metodo',
  junta: 'hay-tiempo', alcancia: 'pequeno-cerdo-capitalista-inversiones',
  frasco: 'que-te-sobre-dinero', dardos: 'a-random-walk-down-wall-street',
  super: 'el-pensamiento-estrategico', palomitas: 'psychonomics',
  ajedrez: 'como-la-vida-imita-al-ajedrez', ovejas: 'el-alquimista',
  cisnes: 'el-cisne-negro', nobel: 'piensalo-otra-vez',
  cena: 'dialogos-de-platon', llaves: 'parafernalia',
  taza: 'lovemarks-the-future-beyond-brands', perra: 'conversaciones-de-fisica-con-mi-perro',
  camion: 'las-casualidades-no-existen', globo: 'diario-emprendedor',
  mago: 'superpoderes-del-exito-para-gente-normal', te: 'carta-desde-japon',
  juguetes: 'small-data-las-pequenas-pistas-que-revelan-grandes-tendencias', mercado: 'piensa-como-un-filosofo-griego',
  tienda: 'el-gato-que-amaba-los-libros', tornillo: 'crea-una-guia-poco-ortodoxa-para-hacer-cosas-que-marquen-la-diferencia',
  pies: 'el-cuerpo-habla', cuadro: 'visual-intelligence-sharpen-your-perception-change-your-life',
  patos: 'una-nueva-tierra', lancha: 'don-t-believe-everything-you-think',
  cerro: 'too-soon-old-to-late-smart', sabana: 'tiende-tu-cama',
  cangrejo: 'adaptarse-a-la-marea', desayuno: 'the-1-dad-book-be-the-best-dad-you-can-be-in-1-hour',
  libreta: 'principios'
};
// La de quien escribe por primera vez en Instagram o en Facebook (/l/hola): va en la respuesta automática, y en Analytics se cuenta aparte (redes / mensaje).
export const HOLA = 'el-poder-de-los-habitos';
// Cómo se llama la historia, en la tarjeta de la liga (LinkedIn la pone debajo del mensaje): las 24 que Badir manda de uno a uno. Nunca dice cuál libro es: se descubre al final.
export const TITULOS = {
  alberca: 'El miedo al agua', galleta: 'La galleta', partido: 'A medio partido', palomitas: 'Las palomitas', brujula: 'La brújula',
  avion: 'El avión', cuadro: 'Tres minutos frente a un cuadro', cancha: 'Barrer la cancha', patos: 'Los patos', letras: 'La clase de caligrafía',
  juguetes: 'Los tenis gastados', nobel: 'El gusto de equivocarse', roca: 'La roca', ajedrez: 'El problema de ajedrez', cohete: 'El cohete',
  mesa: 'La mesa que no cabía', tornillo: 'El desarmador', sandwich: 'El sándwich de cien dólares', musica: 'El canal que nadie quería',
  pizarron: 'Los cuatro cuadros', sushi: 'El cocinero de ochenta años', leche: 'El lechero', abejas: 'La colmena',
  gorriones: 'Los gorriones y el búho'
};
// Las mismas 24 para quien habla inglés (Badir, 30 de diciembre de 2026, 17:43): triggui.com/l/cookie abre en inglés el libro de /l/galleta. La palabra, la suya en español y cómo se llama la historia.
export const INGLES = {
  swimmer: ['alberca', 'Afraid of the water'], cookie: ['galleta', 'The cookie'], game: ['partido', 'In the middle of the game'],
  popcorn: ['palomitas', 'The popcorn'], compass: ['brujula', 'The compass'], plane: ['avion', 'The plane'],
  painting: ['cuadro', 'Three minutes and a painting'], court: ['cancha', 'Sweeping the court'], ducks: ['patos', 'The ducks'],
  lettering: ['letras', 'The calligraphy class'], sneakers: ['juguetes', 'The worn-out sneakers'], prize: ['nobel', 'Glad to be wrong'],
  boulder: ['roca', 'The boulder'], chess: ['ajedrez', 'The chess problem'], rocket: ['cohete', 'The rocket'],
  table: ['mesa', 'The table that did not fit'], screwdriver: ['tornillo', 'The screwdriver'], lobster: ['sandwich', 'The hundred-dollar sandwich'],
  videos: ['musica', 'The channel nobody wanted'], squares: ['pizarron', 'The four squares'], chef: ['sushi', 'The chef past eighty'],
  milkman: ['leche', 'The milkman'], bees: ['abejas', 'The beehive'], sparrows: ['gorriones', 'The sparrows and the owl']
};
