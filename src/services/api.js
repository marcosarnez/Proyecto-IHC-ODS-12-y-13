export async function solicitarApi(ruta, metodo = 'GET', datos) {
  let respuesta;
  try {
    respuesta = await fetch(`/api${ruta}`, {
      method: metodo,
      credentials: 'same-origin',
      headers: datos === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: datos === undefined ? undefined : JSON.stringify(datos),
      signal: AbortSignal.timeout(12000)
    });
  } catch {
    throw new Error('No se pudo conectar con EcoReport. Revisa la conexión y vuelve a intentar.');
  }
  if (!respuesta.headers.get('Content-Type')?.includes('application/json')) {
    throw new Error('El servidor de EcoReport no está disponible.');
  }
  const resultado = await respuesta.json();
  if (!respuesta.ok) {
    const error = new Error(resultado.mensaje || 'No se pudo completar la operación.');
    error.estado = respuesta.status;
    error.campos = resultado.errores || {};
    throw error;
  }
  return resultado;
}
