const C = {
  fondo: '#f2ebde', texto: '#1b365d', tenue: '#4e6076', institucional: '#1b365d',
  verde: '#1b7a6e', suave: '#e4ecf7', borde: '#c9d3df', blanco: '#fcf8ef',
  error: '#b3282c', dorado: '#6c4b16', oro: '#f5e7c8'
};

const pantallas = [];
const trazos = {
  marca: 'M19 4c-7 1-13 2-13 9a5 5 0 0 0 5 5c7 0 8-7 8-14Z M4 20c2-3 4-5 10-9',
  corazon: 'M20.8 5.8a5.1 5.1 0 0 0-7.2 0L12 7.3l-1.6-1.5a5.1 5.1 0 1 0-7.2 7.2L12 22l8.8-9a5.1 5.1 0 0 0 0-7.2Z',
  estrella: 'm12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8-6.2-3.2-6.2 3.2 1.2-6.8-5-4.9 6.9-1L12 2Z',
  mapa: 'M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z M14 10a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z',
  check: 'm5 12 4 4L19 6'
};

function pantalla(id, nombre, ancho, alto, dibujar) {
  const elementos = [];
  const caja = (x, y, w, h, color = C.blanco, borde = C.borde, radio = 9, destino) =>
    elementos.push({ tipo: 'caja', x, y, w, h, color, borde, radio, destino });
  const texto = (valor, x, y, tam = 14, peso = 400, color = C.texto) =>
    elementos.push({ tipo: 'texto', valor, x, y, tam, peso, color });
  const icono = (nombreIcono, x, y, tam, color = C.verde, lleno = false) =>
    elementos.push({ tipo: 'icono', valor: nombreIcono, x, y, tam, color, lleno });
  const boton = (valor, x, y, w, destino, primario = true) => {
    caja(x, y, w, 45, primario ? C.verde : C.blanco, primario ? C.verde : C.borde, 9, destino);
    texto(valor, x + 13, y + 13, 13, 700, primario ? C.blanco : C.institucional);
  };
  const marca = (x, y, color = C.texto) => {
    caja(x, y, 38, 38, C.verde, null, 10);
    icono('marca', x + 8, y + 8, 22, C.blanco);
    texto('EcoReport', x + 49, y + 5, 21, 800, color);
  };
  const header = activo => {
    caja(0, 0, 390, 62, C.blanco, C.borde, 0);
    marca(18, 12);
    if (activo) {
      caja(258, 9, 114, 44, C.oro, C.borde, 9, 'perfil');
      icono('estrella', 268, 24, 15, C.dorado, true);
      texto('50 EcoPuntos', 290, 23, 12, 700, C.dorado);
    } else boton('Ingresar', 280, 9, 92, 'acceso', false);
  };
  const nav = (activa, sesion = false) => {
    caja(0, 780, 390, 64, C.blanco, C.borde, 0);
    [['Mapa', 'mapa'], ['Reportar', 'reporte'], ['Guía', 'guia'], ['Perfil', 'perfil']].forEach(([nombreTab, clave], i) => {
      const x = 9 + 95 * i;
      const destino = !sesion && ['reporte', 'perfil'].includes(clave) ? 'acceso' : clave;
      caja(x, 787, 88, 46, activa === clave ? C.suave : C.blanco, null, 8, destino);
      texto(nombreTab, x + 12, 802, 13, activa === clave ? 700 : 400, C.institucional);
    });
  };
  const panel = activo => {
    caja(0, 0, 225, alto, C.institucional, null, 0);
    marca(23, 24, C.blanco);
    texto('Administración web', 25, 81, 13, 400, '#dce8f8');
    for (const [etiqueta, clave, y] of [['Puntos de acopio', 'admin', 125], ['Bitácora', 'bitacora', 177]]) {
      caja(17, y, 191, 45, clave === activo ? '#304d73' : C.institucional, null, 8, clave);
      texto(etiqueta, 31, y + 13, 14, 700, C.blanco);
    }
    caja(18, alto - 64, 188, 44, C.institucional, null, 8, 'mapa');
    texto('← Volver al mapa', 29, alto - 51, 13, 700, C.blanco);
    texto('Administrador de prueba', ancho - 325, 32, 13, 400, C.tenue);
    boton('Cerrar sesión', ancho - 133, 18, 109, 'salida', false);
  };
  caja(0, 0, ancho, alto, C.fondo, null, 0);
  dibujar({ caja, texto, icono, boton, header, nav, panel });
  pantallas.push({ id, nombre, ancho, alto, elementos });
}

pantalla('mapa', 'Mapa de reciclaje', 390, 844, ({ caja, texto, icono, header, nav }) => {
  header(false);
  texto('Santa Cruz · Campus UCB Norte', 18, 89, 13, 700, C.verde);
  texto('Mapa de reciclaje', 18, 117, 30, 800);
  texto('Encuentra dónde dejar tus residuos.', 18, 160, 15, 400, C.tenue);
  caja(18, 192, 354, 46);
  texto('Busca un punto o dirección', 31, 205, 14, 400, C.tenue);
  for (const [i, mat] of ['Todos', 'Plástico', 'Vidrio', 'Papel'].entries()) {
    caja(18 + i * 89, 250, 82, 44, i === 0 ? C.suave : C.blanco);
    texto(mat, 30 + i * 89, 263, 13, 700);
  }
  caja(18, 312, 354, 293, '#dde6ed');
  for (const [x, y, w, h] of [[72, 313, 4, 291], [259, 313, 11, 291], [19, 387, 352, 7], [19, 513, 352, 9], [19, 557, 351, 4]]) {
    caja(x, y, w, h, '#fcf8ef', null, 0);
  }
  for (const [x, y] of [[101, 524], [186, 444], [288, 359]]) {
    caja(x, y, 34, 34, C.verde, C.blanco, 17, 'detalle');
    icono('mapa', x + 8, y + 7, 18, C.blanco);
  }
  texto('Mapa de referencia del prototipo', 27, 580, 10, 400, C.tenue);
  caja(18, 620, 354, 130);
  texto('Puntos de acopio', 32, 633, 19, 800);
  caja(28, 662, 330, 72, C.blanco, C.borde, 8, 'detalle');
  texto('EcoPunto Campus UCB Norte', 40, 672, 14, 700);
  texto('Patio central · Plástico y papel', 40, 695, 12, 400, C.tenue);
  icono('corazon', 322, 681, 19);
  nav('mapa');
});

pantalla('detalle', 'Ficha del punto', 390, 844, ({ caja, texto, icono, boton, header, nav }) => {
  header(false);
  boton('← Volver al mapa', 18, 84, 150, 'mapa', false);
  texto('EcoPunto Campus', 18, 151, 27, 800);
  texto('UCB Norte', 18, 185, 27, 800);
  texto('Patio central · Km 9 Carretera al Norte', 18, 233, 13, 400, C.tenue);
  caja(18, 275, 181, 32, C.suave, null, 7);
  texto('Ubicación verificada', 30, 282, 12, 700, C.verde);
  caja(18, 326, 354, 148);
  texto('Materiales aceptados', 34, 344, 18, 800);
  texto('Plástico PET', 34, 390, 14, 700);
  texto('Papel y cartón', 34, 427, 14, 700);
  caja(18, 491, 354, 116);
  texto('Horario', 34, 509, 18, 800);
  texto('Lunes a viernes · 07:00 a 21:00', 34, 546, 14, 400, C.tenue);
  boton('Cómo llegar', 18, 631, 121, 'ruta');
  caja(149, 631, 223, 45, C.blanco, C.borde, 9, 'acceso');
  icono('corazon', 160, 644, 19, C.error);
  texto('Guardar en favoritos', 187, 643, 13, 700);
  nav('mapa');
});

pantalla('ruta', 'Trayecto de referencia', 390, 844, ({ caja, texto, icono, boton, header, nav }) => {
  header(false);
  boton('← Volver al punto', 18, 83, 154, 'detalle', false);
  texto('Cómo llegar', 18, 149, 30, 800);
  texto('EcoPunto Campus UCB Norte', 18, 195, 14, 400, C.tenue);
  caja(18, 231, 354, 262, '#dde6ed');
  for (let i = 0; i < 10; i++) caja(82 + i * 18, 414 - i * 13, 9, 5, C.verde, null, 2);
  icono('mapa', 252, 276, 26);
  texto('Trayecto en línea recta', 18, 522, 18, 800);
  texto('Referencia desde el Campus UCB Norte.', 18, 554, 13, 400, C.tenue);
  boton('He llegado al punto', 18, 607, 161, 'mapa');
  boton('Cancelar ruta', 189, 607, 126, 'mapa', false);
  nav('mapa');
});

pantalla('acceso', 'Inicio de sesión y código de acceso', 390, 844, ({ caja, texto, boton, header }) => {
  header(false);
  caja(18, 96, 354, 585, C.blanco);
  texto('Ingresar con correo UCB', 36, 116, 24, 800);
  texto('Confirma tu correo para publicar puntos.', 36, 159, 13, 400, C.tenue);
  for (const [etiqueta, valor, y] of [['Nombre', 'Estudiante de prueba', 203], ['Correo institucional', 'estudiante.demo@ucb.edu.bo', 292], ['Código de 6 dígitos', '135 728', 470]]) {
    texto(etiqueta, 36, y, 13, 700);
    caja(36, y + 22, 318, 45);
    texto(valor, 49, y + 34, 13, 400, C.tenue);
  }
  caja(36, 393, 318, 53, C.suave);
  texto('Bandeja local de prueba', 49, 409, 13, 700, C.verde);
  texto('135728', 277, 408, 14, 800, C.verde);
  boton('Verificar e ingresar', 36, 554, 318, 'reporte');
  boton('Volver al mapa', 36, 610, 318, 'mapa', false);
});

pantalla('reporte', 'Reporte comunitario', 390, 844, ({ caja, texto, boton, header, nav }) => {
  header(true);
  texto('Reportar punto', 18, 92, 30, 800);
  texto('Agrega un contenedor al mapa.', 18, 137, 14, 400, C.tenue);
  caja(18, 175, 354, 285);
  texto('Ubicación del contenedor', 31, 191, 17, 800);
  for (const [etiqueta, valor, y] of [['Nombre del punto', 'Punto Defensa PET', 228], ['Dirección o referencia', 'Patio central del Campus UCB Norte', 312]]) {
    texto(etiqueta, 31, y, 13, 700);
    caja(31, y + 22, 327, 44);
    texto(valor, 42, y + 34, 13, 400, C.tenue);
  }
  boton('Usar ubicación del campus', 31, 396, 221, 'reporte', false);
  caja(18, 477, 354, 110);
  texto('Materiales aceptados', 31, 493, 17, 800);
  caja(31, 528, 120, 40, C.suave);
  caja(161, 528, 108, 40, C.suave);
  texto('✓ Plástico', 42, 539, 13, 700, C.verde);
  texto('✓ Papel', 174, 539, 13, 700, C.verde);
  texto('Indica los datos del contenedor para guardar.', 20, 614, 13, 400, C.tenue);
  boton('Publicar reporte', 18, 657, 170, 'publicado');
  boton('Cancelar', 198, 657, 111, 'mapa', false);
  nav('reporte', true);
});

pantalla('publicado', 'Confirmación de publicación', 390, 844, ({ caja, texto, icono, boton, header, nav }) => {
  header(true);
  caja(18, 128, 354, 360);
  caja(37, 152, 49, 49, C.suave, null, 25);
  icono('check', 50, 164, 23);
  texto('Punto publicado', 37, 221, 26, 800);
  texto('Punto Defensa PET ya está disponible', 37, 272, 14, 400, C.tenue);
  texto('en el mapa.', 37, 294, 14, 400, C.tenue);
  caja(37, 329, 152, 34, C.oro, null, 7);
  icono('estrella', 47, 339, 14, C.dorado, true);
  texto('+50 EcoPuntos', 68, 337, 13, 700, C.dorado);
  boton('Ver punto', 37, 399, 116, 'detalle');
  boton('Volver al mapa', 162, 399, 145, 'mapa', false);
  nav('reporte', true);
});

pantalla('perfil', 'Perfil y favoritos', 390, 844, ({ caja, texto, icono, boton, header, nav }) => {
  header(true);
  texto('Mi perfil', 18, 93, 30, 800);
  texto('estudiante.demo@ucb.edu.bo', 18, 137, 14, 400, C.tenue);
  caja(18, 178, 354, 159);
  texto('Estudiante de prueba', 34, 194, 18, 800);
  icono('estrella', 34, 230, 18, C.dorado, true);
  texto('50 EcoPuntos', 58, 230, 14, 700, C.dorado);
  boton('Cerrar sesión', 34, 270, 134, 'salida', false);
  caja(18, 353, 354, 110);
  icono('corazon', 34, 369, 18, C.error);
  texto('Favoritos', 60, 365, 18, 800);
  texto('EcoPunto Campus UCB Norte', 34, 409, 14, 700);
  caja(18, 479, 354, 150);
  texto('Mis reportes', 34, 494, 18, 800);
  texto('Punto Defensa PET', 34, 531, 14, 700);
  boton('Editar', 34, 561, 84, 'reporte', false);
  boton('Administración web', 18, 656, 184, 'admin', false);
  nav('perfil', true);
});

pantalla('salida', 'Mapa tras cerrar sesión', 390, 844, ({ caja, texto, boton, header, nav }) => {
  header(false);
  texto('Mapa de reciclaje', 18, 100, 30, 800);
  caja(18, 167, 354, 301, '#dde6ed');
  texto('Puntos de acopio', 33, 192, 18, 800);
  boton('Explorar el mapa', 33, 246, 157, 'mapa');
  caja(18, 685, 354, 61, C.institucional, null, 9);
  texto('Sesión cerrada.', 31, 697, 14, 700, C.blanco);
  texto('Estás explorando como invitado.', 31, 720, 12, 400, C.blanco);
  nav('mapa');
});

pantalla('guia', 'Guía de reciclaje', 390, 844, ({ caja, texto, header, nav }) => {
  header(false);
  texto('Guía de reciclaje', 18, 93, 30, 800);
  texto('Prepara tus residuos antes de ir al punto.', 18, 138, 13, 400, C.tenue);
  caja(18, 174, 354, 210);
  texto('Estimación de tu aporte', 33, 190, 18, 800);
  caja(33, 231, 322, 45);
  texto('Botellas de plástico PET · 10 unidades', 46, 244, 13, 700);
  texto('0,35 kg de masa reciclada estimada', 33, 314, 14, 400, C.tenue);
  caja(18, 403, 354, 149);
  texto('Cómo separar los materiales', 33, 423, 18, 800);
  texto('Plástico · Enjuagar y aplastar las botellas.', 33, 468, 13, 400, C.tenue);
  nav('guia');
});

pantalla('admin', 'Web · Gestión de puntos', 1200, 790, ({ caja, texto, boton, panel }) => {
  panel('admin');
  texto('Gestión de puntos', 255, 105, 42, 800);
  texto('Administra los puntos de acopio del mapa de EcoReport.', 257, 164, 15, 400, C.tenue);
  boton('+ Nuevo punto', 1013, 130, 160, 'admin-editar');
  for (const [i, [titulo, valor]] of [['Puntos en el mapa', '7'], ['Verificados', '6'], ['Por verificar', '1']].entries()) {
    const x = 255 + i * 310;
    caja(x, 209, 299, 88);
    texto(titulo, x + 14, 224, 14, 400, C.tenue);
    texto(valor, x + 14, 249, 27, 800);
  }
  caja(255, 314, 920, 387);
  texto('Puntos registrados', 270, 335, 19, 800);
  caja(900, 329, 254, 44);
  texto('Buscar punto o dirección', 912, 344, 13, 400, C.tenue);
  caja(255, 391, 920, 37, C.suave, null, 0);
  for (const [etiqueta, x] of [['Punto de acopio', 270], ['Materiales', 637], ['Estado', 826], ['Acciones', 992]]) texto(etiqueta, x, 400, 12, 700);
  const puntos = ['Punto Defensa PET', 'EcoPunto Campus UCB Norte', 'Punto Cristo Redentor y 8vo Anillo'];
  puntos.forEach((nombre, i) => {
    const y = 433 + i * 71;
    caja(255, y + 56, 920, 1, C.borde, null, 0);
    texto(nombre, 270, y + 9, 15, 700);
    texto('Plástico · Papel', 637, y + 12, 13, 400, C.tenue);
    caja(826, y + 6, 103, 27, i ? C.suave : C.oro, null, 7);
    texto(i ? 'Verificado' : 'Por verificar', 837, y + 10, 12, 700, i ? C.verde : C.dorado);
    boton('Editar', 991, y, 66, 'admin-editar', false);
    boton('Eliminar', 1064, y, 85, 'admin-confirmar', false);
  });
});

pantalla('admin-editar', 'Web · Formulario de administración', 1200, 790, ({ caja, texto, boton, panel }) => {
  panel('admin');
  texto('Gestión de puntos', 255, 105, 42, 800);
  caja(301, 168, 741, 522, '#f8faf7', '#6e7d92', 15);
  texto('Editar punto', 325, 193, 28, 800);
  for (const [etiqueta, valor, y] of [
    ['Nombre del punto', 'Punto Defensa PET', 246], ['Dirección o referencia', 'Patio central del Campus UCB Norte', 315],
    ['Materiales aceptados', 'Plástico · Papel', 385], ['Condición del contenedor', 'Operativo', 455]
  ]) {
    texto(etiqueta, 326, y, 13, 700);
    caja(325, y + 21, 681, 39);
    texto(valor, 338, y + 31, 13, 400, C.tenue);
  }
  texto('✓ Ubicación verificada', 326, 532, 14, 700, C.verde);
  boton('Guardar cambios', 325, 596, 153, 'admin');
  boton('Cancelar', 488, 596, 115, 'admin', false);
});

pantalla('admin-confirmar', 'Web · Confirmar eliminación', 1200, 790, ({ caja, texto, boton, panel }) => {
  panel('admin');
  texto('Gestión de puntos', 255, 105, 42, 800);
  caja(468, 246, 459, 232, C.blanco, '#6e7d92', 15);
  texto('Eliminar punto', 492, 273, 24, 800);
  texto('Se eliminará Punto Defensa PET del mapa', 492, 320, 15, 400, C.tenue);
  texto('y de los favoritos que lo incluyan.', 492, 345, 15, 400, C.tenue);
  boton('Cancelar', 492, 400, 114, 'admin', false);
  caja(619, 400, 141, 45, C.error, null, 9, 'bitacora');
  texto('Eliminar punto', 633, 412, 13, 700, C.blanco);
});

pantalla('bitacora', 'Web · Bitácora de cambios', 1200, 790, ({ caja, texto, panel }) => {
  panel('bitacora');
  texto('Bitácora de cambios', 255, 105, 42, 800);
  texto('Consulta qué cambió en la base de datos y cuándo.', 257, 164, 15, 400, C.tenue);
  caja(255, 210, 920, 380);
  texto('Cambios recientes', 270, 229, 19, 800);
  texto('Operaciones confirmadas por SQLite.', 270, 262, 14, 400, C.tenue);
  caja(255, 310, 920, 39, C.suave, null, 0);
  for (const [etiqueta, x] of [['Operación', 270], ['Punto', 535], ['Fecha · Bolivia', 940]]) texto(etiqueta, x, 320, 12, 700);
  for (const [i, registro] of ['DELETE', 'UPDATE', 'INSERT'].entries()) {
    const y = 365 + i * 64;
    caja(255, y + 48, 920, 1, C.borde, null, 0);
    texto(registro, 270, y, 14, 800, C.verde);
    texto('Punto Defensa PET', 535, y, 15, 700);
    texto('13/12/2026', 940, y, 13, 400, C.tenue);
  }
});

function rgb(color) {
  const valor = Number.parseInt(color.slice(1), 16);
  return { r: ((valor >> 16) & 255) / 255, g: ((valor >> 8) & 255) / 255, b: (valor & 255) / 255 };
}

function svgIcono(elemento) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${elemento.tam}" height="${elemento.tam}" viewBox="0 0 24 24"><path d="${trazos[elemento.valor]}" fill="${elemento.lleno ? elemento.color : 'none'}" stroke="${elemento.color}" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}

async function crearPrototipo(figma) {
  const sello = 'ecoreport-defensa-2026';
  const existente = figma.root.children.find(pagina => pagina.getPluginData('proyecto') === sello);
  if (existente) {
    await figma.setCurrentPageAsync(existente);
    figma.closePlugin('El prototipo ya está en la página EcoReport · Defensa.');
    return;
  }
  const disponibles = await figma.listAvailableFontsAsync();
  const extra = disponibles.some(({ fontName }) => fontName.family === 'Inter' && fontName.style === 'Extra Bold');
  const estilos = { 400: 'Regular', 700: 'Bold', 800: extra ? 'Extra Bold' : 'Bold' };
  await Promise.all([...new Set(Object.values(estilos))].map(style => figma.loadFontAsync({ family: 'Inter', style })));
  const original = figma.currentPage;
  const pagina = figma.createPage();
  pagina.name = 'EcoReport · Defensa';
  await figma.setCurrentPageAsync(pagina);
  try {
    await dibujarPrototipo(figma, pagina, estilos);
    pagina.setPluginData('proyecto', sello);
  } catch (error) {
    await figma.setCurrentPageAsync(original);
    pagina.remove();
    throw error;
  }
  figma.closePlugin('Se crearon los flujos de EcoReport en una página nueva.');
}

async function dibujarPrototipo(figma, pagina, estilos) {
  const marcos = new Map();
  const enlaces = [];
  for (const [i, pantalla] of pantallas.entries()) {
    const marco = figma.createFrame();
    pagina.appendChild(marco);
    marco.name = pantalla.nombre;
    marco.resize(pantalla.ancho, pantalla.alto);
    marco.x = i < 9 ? (i % 5) * 425 : ((i - 9) % 2) * 1240;
    marco.y = i < 9 ? Math.floor(i / 5) * 895 : 1820 + Math.floor((i - 9) / 2) * 840;
    marcos.set(pantalla.id, marco);
    for (const elemento of pantalla.elementos) {
      let nodo;
      if (elemento.tipo === 'caja') {
        nodo = figma.createRectangle();
        nodo.resize(elemento.w, elemento.h);
        nodo.cornerRadius = elemento.radio;
        nodo.fills = [{ type: 'SOLID', color: rgb(elemento.color) }];
        nodo.strokes = elemento.borde ? [{ type: 'SOLID', color: rgb(elemento.borde) }] : [];
        if (elemento.destino) enlaces.push([nodo, elemento.destino]);
      } else if (elemento.tipo === 'texto') {
        nodo = figma.createText();
        nodo.fontName = { family: 'Inter', style: estilos[elemento.peso] };
        nodo.fontSize = elemento.tam;
        nodo.characters = elemento.valor;
        nodo.fills = [{ type: 'SOLID', color: rgb(elemento.color) }];
      } else {
        nodo = figma.createNodeFromSvg(svgIcono(elemento));
        nodo.name = elemento.valor;
      }
      marco.appendChild(nodo);
      nodo.x = elemento.x;
      nodo.y = elemento.y;
    }
  }
  for (const [nodo, destino] of enlaces) {
    const foco = figma.createRectangle();
    nodo.parent.appendChild(foco);
    foco.name = `Enlace a ${marcos.get(destino).name}`;
    foco.resize(nodo.width, nodo.height);
    foco.x = nodo.x;
    foco.y = nodo.y;
    foco.fills = [{ type: 'SOLID', color: rgb(C.blanco), opacity: 0.001 }];
    await foco.setReactionsAsync([{
      trigger: { type: 'ON_CLICK' },
      actions: [{ type: 'NODE', destinationId: marcos.get(destino).id, navigation: 'NAVIGATE', transition: null }]
    }]);
  }
  pagina.flowStartingPoints = [
    { nodeId: marcos.get('mapa').id, name: 'Flujo del estudiante' },
    { nodeId: marcos.get('admin').id, name: 'Administración web' }
  ];
  pagina.selection = [marcos.get('mapa')];
  figma.viewport.scrollAndZoomIntoView([...marcos.values()]);
}

if (typeof figma === 'undefined') {
  module.exports = { pantallas, svgIcono };
} else {
  crearPrototipo(figma).catch(error => figma.closePlugin(`No se terminó la importación: ${error.message}`));
}
