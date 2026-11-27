// grade.dto.ts - dtos de notas
// define los tipos de entrada y salida de la api de notas: crear, listar, avance, actualizar, eliminar y promedio
import { Corte, Grade } from "./grade.model";
import { GradesSummaryDto } from "./subject.dto";

// Crear nota (POST /api/subjects/:subjectId/grades)
export interface CreateGradeDto {
  title: string;
  score: number;
  weight: number;
  corte?: Corte;
  date?: string;
}

export type GradeResponseDto = Grade;

export interface CreateGradeResponseDto {
  message: string;
  grade: GradeResponseDto;
}

// Listado por materia (GET /api/subjects/:subjectId/grades)
export type GradeItemDto = Omit<Grade, "subjectId">;

export interface SubjectGradesResponseDto {
  subjectId: string;
  grades: GradeItemDto[];
  totalWeight: number; // suma de los porcentajes de las notas
  weightedAverage: number; // promedio ponderado de la materia
}

// Consolidado (GET /api/grades) 
export interface ListGradesFilters {
  semester?: number;
  corte?: Corte;
}

export interface GradeListItemDto {
  id: string;
  subjectId: string;
  subjectName: string;
  title: string;
  score: number;
  weight: number;
  corte?: Corte;
  date: string;
}

export interface ListGradesResponseDto {
  data: GradeListItemDto[];
}

// Avance (GET /api/subjects/:subjectId/progress)
export type ProgressStatus =
  | "aprobada" // no queda nada por evaluar y alcanzo la nota minima
  | "reprobada" // no queda nada por evaluar y no la alcanzo
  | "aprobacion_asegurada" // aunque saque 0 en lo que falta, ya aprueba
  | "imposible_aprobar" // necesitaria mas de 5.0 en lo que falta
  | "en_curso";

export interface SubjectProgressDto {
  subjectId: string;
  evaluatedPercentage: number; // porcentaje ya evaluado
  remainingPercentage: number; // porcentaje que falta por evaluar
  accumulatedScore: number;
  currentAverage: number;
  neededToPass: number | null; // null solo si ya no queda porcentaje por evaluar
  minPassingGrade: number;
  status: ProgressStatus;
}

// Actualizacion (PATCH /api/grades/:gradeId)
// todo es opcional: PATCH = actualizacion parcial
export interface UpdateGradeDto {
  title?: string;
  score?: number;
  weight?: number;
  corte?: Corte | null; // null quita el corte de la nota
  date?: string;
}

export interface UpdateGradeResponseDto {
  message: string;
  grade: GradeResponseDto;
}

// Eliminacion (DELETE /api/grades/:gradeId)
export interface DeleteGradeResponseDto {
  message: string;
  deletedId: string;
  subjectId: string;
  gradesSummary: GradesSummaryDto; // resumen de la materia ya sin la nota eliminada
}

// Promedio general (GET /api/grades/average)
export type GradesAverageFilters = Pick<ListGradesFilters, "semester">;

export interface SubjectAverageDto {
  subjectId: string;
  name: string;
  average: number;
  credits: number;
  semester: number;
  status: ProgressStatus;
}

export interface GradesAverageResponseDto {
  pga: number | null; // null si ninguna materia tiene notas todavia
  totalCredits: number; // creditos de las materias con notas (el denominador del pga)
  approvedSubjects: number;
  atRiskSubjects: number;
  ungradedSubjects: number; // materias del alcance consultado que aun no tienen notas
  bySubject: SubjectAverageDto[];
}