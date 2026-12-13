import materiales from '../src/data/materiales.json' with { type: 'json' };

export const MATERIALES = materiales;
export const ESTADOS = {
  operativo: 'Operativo',
  medio: 'Capacidad media',
  lleno: 'Lleno',
  danado: 'Dañado',
  mantenimiento: 'En mantenimiento'
};
export const CAPACIDAD_ESTIMADA = { operativo: 10, medio: 50, lleno: 90, danado: 0, mantenimiento: 0 };
export const MAX_FOTO_BYTES = 5 * 1024 * 1024;
export const TIPOS_FOTO = ['image/jpeg', 'image/png', 'image/webp'];
