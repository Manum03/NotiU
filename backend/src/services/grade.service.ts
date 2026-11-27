
// servicio de calificaciones en firestore y calculo de promedios
// permite crear consultar actualizar y eliminar notas
// tambien calcula el progreso academico y el promedio general ponderado

import { randomUUID } from "node:crypto";
import { db } from "../config/firebase";
import {
  CreateGradeDto,
  CreateGradeResponseDto,
  DeleteGradeResponseDto,
  GradeItemDto,
  GradeListItemDto,
  GradesAverageFilters,
  GradesAverageResponseDto,
  ListGradesFilters,
  ListGradesResponseDto,
  ProgressStatus,
  SubjectAverageDto,
  SubjectGradesResponseDto,
  SubjectProgressDto,
  UpdateGradeDto,
  UpdateGradeResponseDto,
} from "../models/grade.dto";
import { Grade, MIN_PASSING_GRADE } from "../models/grade.model";
import { GradesSummaryDto } from "../models/subject.dto";
import { Subject } from "../models/subject.model";
import { HttpError } from "../utils/http-error";

// notas en firestore: users/{uid}/grades/{gradeId}
const gradesCol = (userId: string) =>
  db.collection("users").doc(userId).collection("grades");

const fromDoc = (id: string, d: FirebaseFirestore.DocumentData): Grade => ({
  id,
  subjectId: String(d.subjectId ?? ""),
  title: String(d.title ?? ""),
  score: Number(d.score ?? 0),
  weight: Number(d.weight ?? 0),
  ...(d.corte ? { corte: d.corte } : {}),
  date: String(d.date ?? ""),
  createdAt: String(d.createdAt ?? ""),
});

const toDoc = ({ id: _id, ...rest }: Grade) => rest;

// consulta las notas del usuario o las de una materia especifica
const loadGrades = async (
  userId: string,
  subjectId?: string,
): Promise<Grade[]> => {
  const query = subjectId
    ? gradesCol(userId).where("subjectId", "==", subjectId)
    : gradesCol(userId);

  const snap = await query.get();
  return snap.docs.map((doc) => fromDoc(doc.id, doc.data()));
};

// agrupa las calificaciones segun el identificador de la materia
const groupBySubject = (grades: Grade[]): Map<string, Grade[]> => {
  const map = new Map<string, Grade[]>();

  for (const g of grades) {
    map.set(g.subjectId, [...(map.get(g.subjectId) ?? []), g]);
  }

  return map;
};

// convierte los valores a centesimas para evitar errores decimales
const toHundredths = (n: number): number => Math.round(n * 100);
const TOTAL_HUNDREDTHS = 10000;
const MAX_SCORE = 5;

const round2 = (n: number): number => Math.round(n * 100) / 100;

// obtiene la fecha actual en formato YYYY-MM-DD
const todayLocal = (): string => {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
};

// prepara los datos de una calificacion para enviarlos en la respuesta
const toGradeItem = ({ subjectId, ...rest }: Grade): GradeItemDto => ({
  ...rest,
});

// calcula la suma de porcentajes y los puntos acumulados de una materia
const totalsOf = (
  subjectGrades: Grade[],
): { weightSum: number; weighted: number } => {
  let weightSum = 0;
  let weighted = 0;

  for (const g of subjectGrades) {
    const w = toHundredths(g.weight);
    weightSum += w;
    weighted += toHundredths(g.score) * w;
  }

  return { weightSum, weighted };
};

// calcula el resumen y el promedio ponderado de las calificaciones
const summarize = (subjectGrades: Grade[]): GradesSummaryDto => {
  const { weightSum, weighted } = totalsOf(subjectGrades);

  return {
    count: subjectGrades.length,
    totalWeight: weightSum / 100,
    weightedAverage:
      weightSum === 0 ? 0 : round2(weighted / weightSum / 100),
  };
};

// realiza una division entera redondeando siempre hacia arriba
const ceilDiv = (a: number, b: number): number => {
  const n = a + b - 1;
  return (n - (n % b)) / b;
};

// calcula el porcentaje evaluado y la nota necesaria para aprobar
const buildProgress = (
  subjectId: string,
  subjectGrades: Grade[],
): SubjectProgressDto => {
  const { weightSum, weighted } = totalsOf(subjectGrades);
  const remaining = TOTAL_HUNDREDTHS - weightSum;
  const minPoints = toHundredths(MIN_PASSING_GRADE) * TOTAL_HUNDREDTHS;
  const missing = minPoints - weighted;

  let neededToPass: number | null;
  let status: ProgressStatus;

  if (remaining === 0) {
    neededToPass = null;
    status = missing <= 0 ? "aprobada" : "reprobada";
  } else if (missing <= 0) {
    neededToPass = 0;
    status = "aprobacion_asegurada";
  } else {
    neededToPass = ceilDiv(missing, remaining) / 100;
    status = neededToPass > MAX_SCORE ? "imposible_aprobar" : "en_curso";
  }

  return {
    subjectId,
    evaluatedPercentage: weightSum / 100,
    remainingPercentage: remaining / 100,
    accumulatedScore: round2(weighted / 1_000_000),
    currentAverage:
      weightSum === 0 ? 0 : round2(weighted / weightSum / 100),
    neededToPass,
    minPassingGrade: MIN_PASSING_GRADE,
    status,
  };
};

// busca una calificacion dentro de las materias pertenecientes al usuario
const findOwnedGrade = async (
  userId: string,
  ownedSubjects: Subject[],
  gradeId: string,
): Promise<Grade> => {
  const snap = await gradesCol(userId).doc(gradeId).get();
  const grade = snap.exists
    ? fromDoc(snap.id, snap.data() ?? {})
    : null;

  if (!grade || !ownedSubjects.some((s) => s.id === grade.subjectId)) {
    throw new HttpError(404, "Calificación no encontrada");
  }

  return grade;
};

// administra las operaciones de consulta y modificacion de calificaciones
export const gradeService = {
  // registra una nueva calificacion y valida que los porcentajes no superen el 100%
  async createGrade(
    subject: Subject,
    dto: CreateGradeDto,
  ): Promise<CreateGradeResponseDto> {
    const usedHundredths = (
      await loadGrades(subject.userId, subject.id)
    ).reduce((sum, g) => sum + toHundredths(g.weight), 0);

    if (
      usedHundredths + toHundredths(dto.weight) >
      TOTAL_HUNDREDTHS
    ) {
      const available = (TOTAL_HUNDREDTHS - usedHundredths) / 100;

      throw new HttpError(400, "Datos inválidos", [
        `La suma de porcentajes supera el 100%: ya hay ${usedHundredths / 100}% asignado y solo quedan ${available}% disponibles`,
      ]);
    }

    const grade: Grade = {
      id: randomUUID(),
      subjectId: subject.id,
      title: dto.title,
      score: dto.score,
      weight: dto.weight,
      corte: dto.corte,
      date: dto.date ?? todayLocal(),
      createdAt: new Date().toISOString(),
    };

    await gradesCol(subject.userId).doc(grade.id).set(toDoc(grade));

    return {
      message: "Calificación registrada",
      grade: { ...grade },
    };
  },

  // devuelve un resumen vacio cuando una materia no tiene calificaciones
  emptySummary(): GradesSummaryDto {
    return summarize([]);
  },

  // obtiene el resumen de las calificaciones de una materia
  async getSummary(
    userId: string,
    subjectId: string,
  ): Promise<GradesSummaryDto> {
    return summarize(await loadGrades(userId, subjectId));
  },

  // obtiene los resumenes de todas las materias de un usuario
  async getSummariesByUser(
    userId: string,
  ): Promise<Map<string, GradesSummaryDto>> {
    const bySubject = groupBySubject(await loadGrades(userId));

    return new Map(
      [...bySubject].map(([subjectId, list]) => [
        subjectId,
        summarize(list),
      ]),
    );
  },

  // obtiene las referencias de las calificaciones de una materia
  async refsBySubject(
    userId: string,
    subjectId: string,
  ): Promise<FirebaseFirestore.DocumentReference[]> {
    const snap = await gradesCol(userId)
      .where("subjectId", "==", subjectId)
      .get();

    return snap.docs.map((doc) => doc.ref);
  },

  // consulta y ordena las calificaciones de una materia
  async listBySubject(
    subject: Subject,
  ): Promise<SubjectGradesResponseDto> {
    const subjectGrades = await loadGrades(subject.userId, subject.id);
    const { totalWeight, weightedAverage } = summarize(subjectGrades);

    const ordered = [...subjectGrades]
      .sort(
        (a, b) =>
          Date.parse(a.date) - Date.parse(b.date) ||
          a.createdAt.localeCompare(b.createdAt),
      )
      .map(toGradeItem);

    return {
      subjectId: subject.id,
      grades: ordered,
      totalWeight,
      weightedAverage,
    };
  },

  // consulta las calificaciones de todas las materias del usuario con filtros
  async listByUser(
    userId: string,
    subjects: Subject[],
    filters: ListGradesFilters,
  ): Promise<ListGradesResponseDto> {
    const subjectById = new Map(subjects.map((s) => [s.id, s]));
    const data: GradeListItemDto[] = [];

    for (const g of await loadGrades(userId)) {
      const subject = subjectById.get(g.subjectId);

      if (!subject) continue;
      if (
        filters.semester !== undefined &&
        subject.semester !== filters.semester
      ) {
        continue;
      }
      if (
        filters.corte !== undefined &&
        g.corte !== filters.corte
      ) {
        continue;
      }

      data.push({
        id: g.id,
        subjectId: g.subjectId,
        subjectName: subject.name,
        title: g.title,
        score: g.score,
        weight: g.weight,
        corte: g.corte,
        date: g.date,
      });
    }

    data.sort(
      (a, b) =>
        Date.parse(b.date) - Date.parse(a.date) ||
        a.subjectName.localeCompare(b.subjectName, "es") ||
        a.title.localeCompare(b.title, "es"),
    );

    return { data };
  },

  // calcula el progreso academico de una materia
  async getProgress(subject: Subject): Promise<SubjectProgressDto> {
    return buildProgress(
      subject.id,
      await loadGrades(subject.userId, subject.id),
    );
  },

  // actualiza una calificacion existente y valida sus porcentajes
  async updateGrade(
    userId: string,
    ownedSubjects: Subject[],
    gradeId: string,
    dto: UpdateGradeDto,
  ): Promise<UpdateGradeResponseDto> {
    const grade = await findOwnedGrade(userId, ownedSubjects, gradeId);

    if (dto.weight !== undefined) {
      const othersHundredths = (
        await loadGrades(userId, grade.subjectId)
      )
        .filter((g) => g.id !== grade.id)
        .reduce((sum, g) => sum + toHundredths(g.weight), 0);

      if (
        othersHundredths + toHundredths(dto.weight) >
        TOTAL_HUNDREDTHS
      ) {
        const available = (TOTAL_HUNDREDTHS - othersHundredths) / 100;

        throw new HttpError(400, "Datos inválidos", [
          `La suma de porcentajes supera el 100%: las demás notas suman ${othersHundredths / 100}% y solo quedan ${available}% disponibles`,
        ]);
      }
    }

    if (dto.title !== undefined) grade.title = dto.title;
    if (dto.score !== undefined) grade.score = dto.score;
    if (dto.weight !== undefined) grade.weight = dto.weight;

    if (dto.corte !== undefined) {
      if (dto.corte === null) {
        delete grade.corte;
      } else {
        grade.corte = dto.corte;
      }
    }

    if (dto.date !== undefined) grade.date = dto.date;

    await gradesCol(userId).doc(grade.id).set(toDoc(grade));

    return {
      message: "Calificación actualizada",
      grade: { ...grade },
    };
  },

  // elimina una calificacion y devuelve el resumen actualizado de la materia
  async deleteGrade(
    userId: string,
    ownedSubjects: Subject[],
    gradeId: string,
  ): Promise<DeleteGradeResponseDto> {
    const grade = await findOwnedGrade(userId, ownedSubjects, gradeId);

    await gradesCol(userId).doc(grade.id).delete();

    return {
      message: "Calificación eliminada correctamente",
      deletedId: grade.id,
      subjectId: grade.subjectId,
      gradesSummary: summarize(
        await loadGrades(userId, grade.subjectId),
      ),
    };
  },

  // calcula el promedio general ponderado por creditos de las materias
  async getAverage(
    userId: string,
    ownedSubjects: Subject[],
    filters: GradesAverageFilters,
  ): Promise<GradesAverageResponseDto> {
    const gradesBySubject = groupBySubject(await loadGrades(userId));

    const inScope = ownedSubjects.filter(
      (s) =>
        filters.semester === undefined ||
        s.semester === filters.semester,
    );

    const bySubject: SubjectAverageDto[] = [];
    let approvedSubjects = 0;
    let atRiskSubjects = 0;
    let ungradedSubjects = 0;
    let totalCredits = 0;
    let weightedHundredths = 0;

    for (const subject of inScope) {
      const subjectGrades = gradesBySubject.get(subject.id) ?? [];

      if (subjectGrades.length === 0) {
        ungradedSubjects++;
        continue;
      }

      const progress = buildProgress(subject.id, subjectGrades);
      const approved =
        progress.status === "aprobada" ||
        progress.status === "aprobacion_asegurada";

      if (approved) approvedSubjects++;
      else if (progress.currentAverage < MIN_PASSING_GRADE) {
        atRiskSubjects++;
      }

      weightedHundredths +=
        Math.round(progress.currentAverage * 100) * subject.credits;

      totalCredits += subject.credits;

      bySubject.push({
        subjectId: subject.id,
        name: subject.name,
        average: progress.currentAverage,
        credits: subject.credits,
        semester: subject.semester,
        status: progress.status,
      });
    }

    bySubject.sort(
      (a, b) =>
        a.semester - b.semester ||
        a.name.localeCompare(b.name, "es"),
    );

    return {
      pga:
        totalCredits === 0
          ? null
          : Math.round(weightedHundredths / totalCredits) / 100,
      totalCredits,
      approvedSubjects,
      atRiskSubjects,
      ungradedSubjects,
      bySubject,
    };
  },
};
