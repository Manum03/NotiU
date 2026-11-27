// grade.model.ts - modelo de notas
// define los cortes, la estructura de una nota y la nota minima para aprobar una materia

// cortes (periodos de evaluacion) en los que se puede clasificar una nota
export const CORTES = [1, 2, 3, 4] as const;
export type Corte = (typeof CORTES)[number];

// una nota de una materia
export interface Grade {
  id: string;
  subjectId: string; // la propiedad se deriva de la materia: no se guarda userId aqui
  title: string;
  score: number; // 0.0 - 5.0
  weight: number; // 1 - 100 (porcentaje de la nota final)
  corte?: Corte; // opcional: corte al que pertenece la nota
  date: string; // iso 8601, tal como la envio el cliente
  createdAt: string; // iso 8601
}

// nota minima para aprobar una materia (escala 0.0 a 5.0)
export const MIN_PASSING_GRADE = 3.0;