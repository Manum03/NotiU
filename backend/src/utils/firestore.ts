import { Timestamp } from "firebase-admin/firestore";

// convierte los valores de firestore en objetos date
export const toDate = (value: unknown): Date | null => {
  if (value === null || value === undefined) return null;
  if (value instanceof Timestamp) return value.toDate();
  if (value instanceof Date) return value;

  if (typeof value === "string" || typeof value === "number") {
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? null : d;
  }

  return null;
};

// devuelve una fecha valida o la fecha actual
export const toDateOrNow = (value: unknown): Date => toDate(value) ?? new Date();

// convierte una fecha en formato iso o devuelve null
export const iso = (d: Date | null): string | null => (d ? d.toISOString() : null);

// divide un arreglo en grupos del tamaño indicado
export const chunk = <T>(items: T[], size: number): T[][] => {
  const out: T[][] = [];

  for (let i = 0; i < items.length; i += size) {
    out.push(items.slice(i, i + size));
  }

  return out;
};
