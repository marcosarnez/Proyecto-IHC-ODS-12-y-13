const FACTORES = {
  plastico: { peso: 0.035, co2: 1.5, agua: 0.8 },
  vidrio: { peso: 0.35, co2: 0.3, agua: 0.2 },
  carton: { peso: 0.25, co2: 0.9, agua: 1.5 },
  metales: { peso: 0.015, co2: 9, agua: 3.2 },
  pilas: { peso: 0.025, co2: 2.1, agua: 4 }
};

export function estimarDeposito(material, unidades) {
  if (!Object.hasOwn(FACTORES, material) || !Number.isInteger(unidades) || unidades < 1 || unidades > 500) return null;
  const { peso, co2, agua } = FACTORES[material];
  return { kg: unidades * peso, co2: unidades * peso * co2, agua: unidades * agua };
}
