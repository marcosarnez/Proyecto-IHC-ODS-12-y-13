import { writeFileSync } from 'node:fs';

const ANCHO = 1440;
const ALTO = 900;
const color = {
  fondo: '#f2ebde', barra: '#1b365d', activo: '#304d73', verde: '#1b7a6e', hoja: '#eaf5e8',
  borde: '#c9d3df', claro: '#e4ecf7', blanco: '#fcf8ef', texto: '#1b365d', tenue: '#4e6076',
  oro: '#f5e7c8', dorado: '#6c4b16'
};
const pantallas = [];
const escapar = valor => valor.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

function pantalla(id, activa, contenido, { invitado = false } = {}) {
  const piezas = [];
  const rect = (x, y, w, h, fill = color.blanco, stroke = color.borde, r = 12) => {
    piezas.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}"/>`);
  };
  const label = (valor, x, y, size = 16, weight = 500, fill = color.texto) => {
    piezas.push(`<text x="${x}" y="${y}" font-family="Inter, Arial, sans-serif" font-size="${size}" font-weight="${weight}" fill="${fill}">${escapar(valor)}</text>`);
  };
  const boton = (valor, x, y, w, { suave = false, inverso = false } = {}) => {
    rect(x, y, w, 46, suave ? color.claro : inverso ? '#f5e7c8' : color.verde, suave ? color.borde : 'none', 9);
    label(valor, x + 14, y + 28, 15, 700, suave || inverso ? color.barra : color.blanco);
  };
  const bloque = (x, y, w, h, titulo, fondo) => {
    rect(x, y, w, h, fondo);
    label(titulo, x + 19, y + 36, 20, 750);
  };
  const campo = (x, y, w, etiqueta, valor) => {
    label(etiqueta, x, y, 14, 700);
    rect(x, y + 11, w, 43, color.blanco, color.borde, 8);
    label(valor, x + 12, y + 38, 15, 500, color.tenue);
  };
  const pin = (x, y) => {
    rect(x - 15, y - 15, 30, 30, color.verde, color.blanco, 15);
    piezas.push(`<path d="M${x} ${y - 6}a4 4 0 0 1 4 4c0 3-4 7-4 7s-4-4-4-7a4 4 0 0 1 4-4z" fill="none" stroke="#fff" stroke-width="1.5"/>`);
  };
  const mapa = (x, y, w, h, varios = false) => {
    rect(x, y, w, h, '#dde9d9', '#bfd3c3');
    rect(x + w * .1, y + h * .08, w * .14, h * .19, '#c4debf', 'none');
    rect(x + w * .7, y + h * .63, w * .22, h * .22, '#c3dcca', 'none');
    for (const fraccion of [.2, .39, .56, .77]) rect(x + w * fraccion, y + 7, 7, h - 14, '#f5f8ed', 'none', 0);
    for (const fraccion of [.34, .54, .74]) rect(x + 7, y + h * fraccion, w - 14, 7, '#f5f8ed', 'none', 0);
    piezas.push(`<path d="M${x + 5} ${y + h * .85} Q${x + w * .4} ${y + h * .62} ${x + w * .77} ${y + h * .2}" stroke="#c4a35a" stroke-width="8" fill="none"/>`);
    pin(x + w * .55, y + h * .4);
    if (varios) {
      pin(x + w * .31, y + h * .69);
      pin(x + w * .76, y + h * .23);
      pin(x + w * .39, y + h * .52);
    }
    label('Referencia del Campus UCB Norte', x + 13, y + h - 13, 12, 600, color.tenue);
  };
  const titulo = (texto, descripcion) => {
    label(texto, 275, 151, 41, 800);
    label(descripcion, 275, 189, 17, 500, color.tenue);
  };

  rect(0, 0, ANCHO, ALTO, color.fondo, 'none', 0);
  rect(0, 0, 241, ALTO, color.barra, 'none', 0);
  rect(25, 24, 38, 38, '#1b7a6e', 'none', 10);
  piezas.push('<path d="M35 51c0-11 12-14 18-15-1 11-5 17-13 17m-7 2l13-11" stroke="#f8fff6" stroke-width="2" fill="none"/>');
  label('EcoReport', 76, 52, 24, 800, color.blanco);
  for (const [i, menu] of ['Mapa', 'Reportar', 'Guía', 'Perfil'].entries()) {
    const y = 106 + 57 * i;
    if (activa === menu) rect(16, y, 209, 48, color.activo, 'none', 8);
    label(['⌖', '+', '▤', '○'][i], 33, y + 30, 17, 700, '#dce8f8');
    label(menu, 62, y + 30, 16, 680, color.claro);
  }
  piezas.push('<path d="M0 726c112-80 182-62 241 15v159H0z" fill="#274364"/><path d="M0 801c87-30 180-22 241 40v59H0z" fill="#304d73"/>');
  label('Administración web', 32, 862, 15, 650, color.hoja);
  rect(241, 0, ANCHO - 241, 74, color.claro, 'none', 0);
  label('Campus UCB Norte · Santa Cruz', 274, 44, 14, 670, color.tenue);
  boton(invitado ? 'Ingresar' : '★  50 EcoPuntos', invitado ? 1271 : 1240, 14, invitado ? 133 : 164, { suave: true });
  contenido({ rect, label, boton, bloque, mapa, campo, titulo, piezas });
  pantallas.push({ id, svg: piezas.join('\n') });
}

function areaMapa({ rect, label, boton, bloque, mapa, piezas }) {
  rect(270, 107, 1133, 151, '#1b365d', 'none', 16);
  piezas.push('<path d="M1260 108c-10 48 65 73 141 79m-104-79c-5 32 46 46 104 55m-39-55c10 14 23 24 39 27" stroke="#7390ad" fill="none" stroke-width="1.5"/>');
  label('Santa Cruz · Campus UCB Norte', 295, 145, 14, 700, '#f5e7c8');
  label('Mapa de reciclaje', 295, 195, 43, 800, '#f3fbf2');
  label('Encuentra dónde dejar tus residuos y comparte nuevos puntos de acopio.', 295, 228, 16, 500, '#dce8f8');
  boton('＋ Reportar punto', 1207, 192, 168, { inverso: true });
  rect(270, 278, 321, 48, color.claro);
  label('Busca un punto o dirección', 286, 307, 15, 500, color.tenue);
  let x = 604;
  for (const [mat, ancho] of [['Todos', 76], ['Plástico', 89], ['Vidrio', 77], ['Papel', 75], ['Cartón', 79], ['Pilas / RAEE', 118], ['Metales', 94]]) {
    rect(x, 279, ancho, 46, mat === 'Todos' ? '#dceee8' : color.claro, color.borde, 9);
    label(mat, x + 13, 307, 13, 680, color.barra);
    x += ancho + 8;
  }
  mapa(270, 343, 736, 522, true);
  bloque(1022, 343, 381, 522, 'Puntos de acopio', '#e4ecf7');
  label('6 puntos encontrados', 1041, 403, 14, 500, color.tenue);
  for (const [i, [nombre, lugar, estado]] of [
    ['EcoPunto Campus UCB Norte', 'Patio central · Km 9 Carretera al Norte', '0 m · Verificado'],
    ['Punto El Remanso', 'Av. Principal · Zona Norte', '1,2 km · Verificado'],
    ['Punto Cristo Redentor y 8vo Anillo', 'Camellón Norte · Av. Cristo Redentor', '1,7 km · Verificado']
  ].entries()) {
    const y = 420 + i * 131;
    rect(1034, y, 354, 119);
    label(nombre, 1048, y + 28, 16, 760);
    label(lugar, 1048, y + 52, 13, 500, color.tenue);
    label(estado, 1048, y + 74, 13, 660, color.verde);
    label('♡', 1353, y + 75, 22, 660, color.verde);
    rect(1048, y + 85, 67, 21, '#e3efdf', 'none', 5);
    label('Plástico', 1055, y + 100, 12, 650, color.verde);
  }
}

pantalla('web-mapa', 'Mapa', areaMapa, { invitado: true });

pantalla('web-detalle', 'Mapa', ({ titulo, rect, label, boton, bloque, mapa }) => {
  titulo('EcoPunto Campus UCB Norte', 'Patio central · Km 9 Carretera al Norte');
  rect(271, 224, 577, 55, '#e4f2e3');
  label('Operativo · Ubicación verificada · Acceso habilitado', 292, 258, 16, 680, color.verde);
  bloque(271, 294, 577, 185, 'Materiales aceptados');
  for (const [i, mat] of ['Plástico PET', 'Papel y cartón', 'Pilas / RAEE'].entries()) label('✓  ' + mat, 292, 361 + 42 * i, 16, 650);
  bloque(271, 494, 577, 164, 'Horario e indicaciones');
  label('Lunes a viernes · 07:00 a 21:00', 292, 562, 17);
  label('Área de acopio junto al bloque de aulas.', 292, 600, 15, 500, color.tenue);
  bloque(866, 224, 537, 539, 'Ubicación del punto', '#e4ecf7');
  mapa(886, 280, 497, 365);
  boton('Cómo llegar', 886, 682, 151);
  boton('♡ Guardar en favoritos', 1048, 682, 226, { suave: true });
});

pantalla('web-acceso', 'Reportar', ({ rect, label, campo, boton }) => {
  rect(271, 119, 1132, 715, '#e4ecf7', '#c9d3df', 18);
  rect(512, 146, 630, 676, color.blanco, color.borde, 16);
  label('Ingresar con correo UCB', 543, 201, 32, 800);
  label('Usa una cuenta de prueba para recorrer el formulario.', 543, 243, 16, 500, color.tenue);
  campo(543, 283, 567, 'Nombre', 'Estudiante de prueba');
  campo(543, 365, 567, 'Correo institucional', 'estudiante.demo@ucb.edu.bo');
  campo(543, 447, 567, 'Clave de la demo', '••••••••••••••••');
  rect(543, 519, 567, 45, '#dceee8');
  label('Bandeja de prueba   ·   135728', 559, 548, 15, 650, color.verde);
  campo(543, 600, 567, 'Código de 6 dígitos', '135728');
  boton('Verificar e ingresar', 543, 683, 230);
  boton('Volver al mapa', 788, 683, 156, { suave: true });
}, { invitado: true });

function areaReporte({ titulo, bloque, campo, label, boton }) {
  titulo('Reportar punto', 'Agrega un contenedor al mapa de la comunidad.');
  bloque(271, 222, 602, 386, 'Ubicación del contenedor');
  campo(293, 298, 551, 'Nombre del punto', 'Punto Defensa PET');
  campo(293, 380, 551, 'Dirección o referencia', 'Patio central del Campus UCB Norte');
  boton('Usar ubicación del campus', 293, 453, 251, { suave: true });
  campo(293, 547, 265, 'Latitud', '−17.6939');
  campo(578, 547, 266, 'Longitud', '−63.1481');
  bloque(892, 222, 511, 386, 'Información del punto');
  campo(912, 298, 470, 'Condición', 'Operativo');
  campo(912, 380, 470, 'Horario (opcional)', 'Lunes a viernes · 07:00 a 21:00');
  campo(912, 463, 470, 'Indicaciones (opcional)', 'Junto al bloque de aulas');
  bloque(271, 626, 602, 132, 'Materiales aceptados', '#e4ecf7');
  label('✓  Plástico     ✓  Papel      Vidrio      Cartón', 293, 708, 17, 630, color.verde);
  bloque(892, 626, 511, 132, 'Foto del contenedor (opcional)', '#e4ecf7');
  label('JPG, PNG o WebP de hasta 2 MB.', 913, 708, 15, 500, color.tenue);
  boton('Publicar reporte', 271, 790, 182);
  boton('Cancelar', 466, 790, 125, { suave: true });
}

pantalla('web-reporte', 'Reportar', areaReporte);

pantalla('web-publicado', 'Reportar', (dibujo) => {
  areaReporte(dibujo);
  const { rect, label, boton } = dibujo;
  rect(241, 75, 1199, 825, '#ceddef', 'none', 0);
  rect(532, 218, 616, 419, color.blanco, color.borde, 18);
  rect(562, 252, 57, 57, '#e5f2e5', 'none', 28);
  label('✓', 580, 290, 26, 800, color.verde);
  label('Punto publicado', 563, 365, 37, 800);
  label('Punto Defensa PET ya está disponible en el mapa.', 563, 405, 18, 500, color.tenue);
  rect(563, 441, 167, 37, color.oro, 'none', 7);
  label('★  +50 EcoPuntos', 574, 467, 15, 700, color.dorado);
  boton('Ver punto', 563, 529, 142);
  boton('Volver al mapa', 719, 529, 167, { suave: true });
});

pantalla('web-perfil', 'Perfil', ({ titulo, bloque, label, boton }) => {
  titulo('Mi perfil', 'estudiante.demo@ucb.edu.bo');
  bloque(271, 227, 510, 233, 'Estudiante de prueba', '#e4ecf7');
  label('★  50 EcoPuntos', 291, 325, 23, 750, color.dorado);
  boton('Cerrar sesión', 291, 382, 156, { suave: true });
  bloque(800, 227, 603, 194, '♡ Favoritos');
  label('EcoPunto Campus UCB Norte', 820, 335, 17, 720);
  label('Patio central · Km 9 Carretera al Norte', 820, 367, 15, 500, color.tenue);
  bloque(800, 438, 603, 222, 'Mis reportes');
  label('Punto Defensa PET', 820, 532, 17, 720);
  boton('Editar', 820, 571, 112, { suave: true });
});

pantalla('web-guia', 'Guía', ({ titulo, bloque, campo, label, boton }) => {
  titulo('Guía de reciclaje', 'Prepara tus residuos y estima el aporte de tus depósitos.');
  bloque(271, 225, 583, 388, 'Estimación de tu aporte', '#e4ecf7');
  campo(292, 306, 338, 'Material', 'Botellas de plástico PET');
  campo(650, 306, 182, 'Unidades', '10');
  label('0,35 kg de masa reciclada estimada', 293, 424, 20, 750, color.verde);
  label('0,53 kg de CO₂ evitado estimado', 293, 471, 17, 600, color.tenue);
  boton('Ingresar para registrar', 293, 532, 214);
  bloque(876, 225, 527, 472, 'Cómo separar los materiales');
  for (const [i, nombre] of ['Plástico', 'Vidrio', 'Papel', 'Cartón', 'Pilas / RAEE', 'Metales'].entries()) {
    label('▸  ' + nombre, 896, 313 + 58 * i, 17, 680);
  }
}, { invitado: true });

pantalla('web-ruta', 'Mapa', ({ titulo, bloque, mapa, label, boton }) => {
  titulo('Cómo llegar', 'EcoPunto Campus UCB Norte');
  mapa(271, 220, 741, 607, true);
  bloque(1030, 220, 373, 299, 'Desde Campus UCB Norte', '#e4ecf7');
  label('Trayecto en línea recta', 1049, 310, 17, 760);
  label('Tiempo y distancia de referencia.', 1049, 348, 15, 500, color.tenue);
  boton('He llegado al punto', 1049, 397, 207);
  boton('Cancelar ruta', 1049, 451, 154, { suave: true });
});

pantalla('web-salida', 'Mapa', (dibujo) => {
  areaMapa(dibujo);
  const { rect, label } = dibujo;
  rect(1003, 796, 386, 63, color.barra, 'none');
  label('Sesión cerrada. Estás explorando como invitado.', 1020, 835, 14, 680, color.blanco);
}, { invitado: true });

const grupos = pantallas.map(({ id, svg }, i) => `<g id="${id}" transform="translate(${32 + (i % 2) * 1484} ${32 + Math.floor(i / 2) * 942})">
${svg}
</g>`);
const alto = Math.ceil(pantallas.length / 2) * 942 + 22;
writeFileSync(new URL('./EcoReport-Escritorio.svg', import.meta.url),
  `<svg xmlns="http://www.w3.org/2000/svg" width="2988" height="${alto}" viewBox="0 0 2988 ${alto}">
${grupos.join('\n')}
</svg>
`);
