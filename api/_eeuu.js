// 🇺🇸 ¿Es un número de Estados Unidos? Meta no entrega ahí las plantillas de marketing, y eso es el mensaje del lunes: ni se promete ni se ofrece; a esa persona, por correo (Badir, 30 de diciembre de 2026, 21:11).
// Lo que se le contesta a quien escribe sí llega. Del +1 se quitan Canadá y las islas. La misma lista vive en el Apps Script (waEsEEUU_) y en el formulario (sitio.js); scripts/prueba-wa.mjs las compara.
export const MAS_UNO_SIN_EEUU = '204 226 236 249 250 257 263 289 306 343 354 365 367 368 382 403 416 418 428 431 437 438 450 460 468 474 506 514 519 548 579 581 584 587 600 604 613 622 639 647 672 683 705 709 742 753 778 780 782 807 819 825 867 873 879 902 905 942 242 246 264 268 284 345 441 473 649 658 664 721 758 767 784 787 809 829 849 868 869 876 939'.split(' ');
export const esEEUU = (tel) => { const d = String(tel == null ? '' : tel).replace(/\D/g, ''); return /^1\d{10}$/.test(d) && !MAS_UNO_SIN_EEUU.includes(d.slice(1, 4)); };
/** El mensaje ya escrito de triggui.com/si y de triggui.com/yes (api/liga.js), que el robot reconoce (pideCadaLunes, en api/wa.js). */
export const CADA_LUNES = { es: 'Sí, quiero uno cada lunes', en: 'Yes, one every Monday' };
