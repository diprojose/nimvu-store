/**
 * Plato para mascotas personalizable: reglas del nombre y geometría de la
 * vista previa.
 *
 * Las reglas son las mismas del backend (nimvu-be-nest/src/orders/custom-text.ts
 * → parsePetName); allá se vuelven a validar porque lo que se guarda es lo que
 * se graba.
 *
 * La geometría copia los parámetros del modelo de impresión
 * (Productos/plato-mascotas/plato-mascotas.scad, tamaño 16): así la onda y el
 * tamaño de letra de la vista previa son los del plato real.
 */

export const PET_NAME_MAX_LENGTH = 12;
const PET_NAME_ALLOWED = /^[\p{L}\p{N} '&-]+$/u;

export function normalizePetName(raw: string): string {
  return raw.replace(/\s+/g, " ").trim();
}

/** Mensaje para el cliente, o `null` si el nombre sirve. */
export function petNameError(raw: string): string | null {
  const name = normalizePetName(raw);
  if (!name) return "Escribe el nombre de tu mascota para verlo en el plato.";
  if (name.length > PET_NAME_MAX_LENGTH) {
    return `El nombre puede tener máximo ${PET_NAME_MAX_LENGTH} caracteres.`;
  }
  if (!PET_NAME_ALLOWED.test(name)) {
    return "Usa solo letras, números, espacios y los signos ' - &.";
  }
  return null;
}

/** Medidas del soporte en mm (las del .scad para el plato de 16 cm). */
export const BOWL = {
  alto: 130,
  rTop: 85,
  rBot: 85 + 130 * Math.tan((8 * Math.PI) / 180),
  /** Radio de la pestaña del plato de acero y del hueco donde entra. */
  rRim: 80,
  rHole: 71,
  zCorte: 0.45 * 130,
  onda: 0.18 * 130,
  letraMax: 30,
} as const;

export const bowlRadius = (z: number) => BOWL.rBot + ((BOWL.rTop - BOWL.rBot) * z) / BOWL.alto;

/** Altura del corte entre funda y base según el ángulo (grados). */
export const splitZ = (deg: number) => BOWL.zCorte + BOWL.onda * Math.cos((2 * deg * Math.PI) / 180);

/** Altura y tamaño de letra del nombre, con la misma fórmula del .scad. */
export function nameLayout(name: string) {
  const zFrente = BOWL.zCorte - BOWL.onda;
  const anchoMax = 1.45 * bowlRadius(zFrente);
  const letras = Math.max(name.length, 1);
  return {
    size: Math.min(BOWL.letraMax, anchoMax / (0.75 * letras)),
    z: (zFrente + BOWL.alto) / 2,
  };
}
