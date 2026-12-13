const ENTIDADES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const textoHtml = (valor) => String(valor ?? '').replace(/[&<>"']/g, caracter => ENTIDADES[caracter]);
