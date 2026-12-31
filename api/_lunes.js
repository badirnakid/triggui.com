// 📅 La historia de cada lunes: una sola fuente para la firma de correo (/lunes) y para el calendario (/lunes.ics). C1123, go de Badir del 30 de diciembre de 2026, 17:40.
// Es la misma de su boletín de LinkedIn, «Una historia para tu lunes». Son 53 de las 59 de _palabras.js; se quedan fuera seis que no van con un lunes en la mañana (cena, dardos, mariposas, pies, platano y veinte).
// Cada una dura una semana, de lunes a domingo, con la hora de México; alcanzan para todo 2027 y, al acabarse, vuelven a empezar (el 3 de enero de 2028). Las cuida scripts/prueba-lunes.mjs.
import { PALABRAS, TITULOS, INGLES } from './_palabras.js';
export const PRIMERO = '2026-12-28', ZONA = 'America/Mexico_City';
// Las primeras catorce son las que ya están programadas en LinkedIn, del 28 de diciembre al 29 de marzo; las diez que siguen, las que también tienen liga en inglés, para que el boletín pueda seguir igual hasta junio.
export const ORDEN = ('alberca palomitas cancha avion tornillo galleta nobel sandwich pizarron gorriones cuadro abejas ajedrez brujula '
  + 'partido juguetes sushi musica leche roca cohete mesa letras patos '
  + 'junta frasco gato taza pan camion cuento te boton llaves cuchara globo perra super tienda jazz cisnes mago sandia alcancia ovejas mercado imprenta '
  + 'lancha cerro sabana cangrejo desayuno libreta').split(' ');   // las seis últimas, del 22 de noviembre al 27 de diciembre de 2027
// Cómo se llaman las que no iban en los mensajes de LinkedIn (esas ya tienen nombre en TITULOS y en INGLES). Dicen de qué va, nunca cuál libro es.
const MAS = {
  cuchara: ['La palabra cuchara', 'The word spoon'], gato: ['El gato que espera', 'The cat that waits'], pan: ['La panadería sin letrero', 'The bakery with no sign'], sandia: ['La señora de la sandía', 'The watermelon lady'],
  jazz: ['Los músicos de jazz', 'The jazz musicians'], imprenta: ['El susto de la imprenta', 'The printing press scare'], boton: ['Un solo botón', 'Just one button'], cuento: ['Cuentos de sesenta segundos', 'One-minute bedtime stories'],
  junta: ['La junta que se canceló', 'The canceled meeting'], alcancia: ['La alcancía llena', 'The full piggy bank'], frasco: ['El frasco de la cocina', 'The jar in the kitchen'], super: ['La fila del súper', 'The checkout line'],
  ovejas: ['El pastor y el tesoro', 'The shepherd and the treasure'], cisnes: ['El cisne que no era blanco', 'The swan that was not white'], llaves: ['Lo que traía en la bolsa', 'What was in her bag'], taza: ['La taza despostillada', 'The chipped mug'],
  perra: ['El plan para atrapar a la ardilla', 'The plan to catch the squirrel'], camion: ['El camión que se les fue', 'The bus they missed'], globo: ['El globo', 'The hot-air balloon'], mago: ['El mejor truco del mago', 'The magician’s best trick'],
  te: ['El té sin prisa', 'Tea with no rush'], mercado: ['El sabio descalzo', 'The barefoot wise man'], tienda: ['El gato que hablaba', 'The cat that could talk'],
  lancha: ['Un golpe en el agua', 'A bump on the water'], cerro: ['El soldado y el mapa', 'The soldier and the map'], sabana: ['La primera tarea del día', 'The first task of the day'], cangrejo: ['El cangrejo', 'The crab'],
  desayuno: ['El desayuno que salió mal', 'The breakfast that went wrong'], libreta: ['La libreta de los errores', 'The notebook of mistakes']
};
const DIA = 864e5, utc = (iso) => new Date(iso + 'T12:00:00Z');
export const suma = (iso, n) => new Date(utc(iso).getTime() + n * DIA).toISOString().slice(0, 10);
/** El lunes de la semana en que cae una fecha, con la hora de México: el domingo en la noche todavía es el de antes. */
export function lunesDe(fecha = new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: ZONA, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(fecha).map((x) => [x.type, x.value])), hoy = `${p.year}-${p.month}-${p.day}`;
  return suma(hoy, -((utc(hoy).getUTCDay() + 6) % 7));
}
/** Cuál le toca a ese lunes. */
export const palabraDe = (lunes) => { const n = Math.round((utc(lunes) - utc(PRIMERO)) / (7 * DIA)), t = ORDEN.length; return ORDEN[((n % t) + t) % t]; };
const EN = Object.fromEntries(Object.entries(INGLES).map(([w, [es, t]]) => [es, [w, t]]));
export const nombreDe = (w, en) => (MAS[w] ? MAS[w][en ? 1 : 0] : en ? EN[w][1] : TITULOS[w]);
export const libroDe = (w) => PALABRAS[w];
/** La página de su libro: la que abre en su primera página, y dice de dónde viene (firma o calendario). */
export const abre = (w, en, de) => 'https://app.triggui.com/?libro=' + PALABRAS[w] + '&hoja=1&de=amigo&lang=' + (en ? 'en' : 'es') + '&utm_source=' + de + '&utm_medium=lunes&utm_campaign=' + w;
