//grade.controller.ts - Controlador de notas
//Crea, lista, actualiza y elimina notas, y calcula el progreso por materia y el promedio
//Siempre trabaja solo con las materias del usuario autenticado

import { Request, Response } from "express";
import { AuthLocals } from "../middlewares/auth.middleware";
import {
  CreateGradeResponseDto,
  DeleteGradeResponseDto,
  GradesAverageResponseDto,
  ListGradesResponseDto,
  SubjectGradesResponseDto,
  SubjectProgressDto,
  UpdateGradeResponseDto,
} from "../models/grade.dto";
import { gradeService } from "../services/grade.service";
import { subjectService } from "../services/subject.service";
import {
  validateAverageQuery,
  validateCreateGrade,
  validateGradeId,
  validateListGradesQuery,
  validateSubjectId,
  validateUpdateGrade,
} from "../utils/validators";

export const gradeController = {
  // Crea una nota dentro de una materia del usuario
  async create(req: Request, res: Response<CreateGradeResponseDto>): Promise<void> {
    const { session } = res.locals as AuthLocals;
    const subjectId = validateSubjectId(req.params.subjectId); // 400 si el ID no es UUID
    const dto = validateCreateGrade(req.body); // 400 si el body es inválido

    // 404 si la materia no existe o no es del usuario (el mismo error en ambos casos)
    const subject = await subjectService.getOwnedSubject(session.userId, subjectId);

    res.status(201).json(await gradeService.createGrade(subject, dto));
  },

  // Lista las notas de una materia
  async listBySubject(req: Request, res: Response<SubjectGradesResponseDto>): Promise<void> {
    const { session } = res.locals as AuthLocals;
    const subjectId = validateSubjectId(req.params.subjectId); // 400 si el ID no es UUID
    const subject = await subjectService.getOwnedSubject(session.userId, subjectId); // 404

    res.status(200).json(await gradeService.listBySubject(subject));
  },

  // Lista todas las notas del usuario (consolidado)
  async list(req: Request, res: Response<ListGradesResponseDto>): Promise<void> {
    const { session } = res.locals as AuthLocals;
    const filters = validateListGradesQuery(req.query); // 400 si los filtros son inválidos

    // Solo las materias del usuario: de ahí sale el aislamiento del consolidado
    const subjects = await subjectService.getOwnedSubjects(session.userId);

    res.status(200).json(await gradeService.listByUser(session.userId, subjects, filters));
  },

  // Devuelve el progreso de una materia
  async getProgress(req: Request, res: Response<SubjectProgressDto>): Promise<void> {
    const { session } = res.locals as AuthLocals;
    const subjectId = validateSubjectId(req.params.subjectId); // 400 si el ID no es UUID
    const subject = await subjectService.getOwnedSubject(session.userId, subjectId); // 404

    res.status(200).json(await gradeService.getProgress(subject));
  },

  // Actualiza una nota existente
  async update(req: Request, res: Response<UpdateGradeResponseDto>): Promise<void> {
    const { session } = res.locals as AuthLocals;
    const gradeId = validateGradeId(req.params.gradeId); // 400 si el ID no es UUID
    const dto = validateUpdateGrade(req.body); // 400 si el body es inválido

    // El service comprueba que la nota pertenezca a una de SUS materias (404 si no)
    const subjects = await subjectService.getOwnedSubjects(session.userId);

    res.status(200).json(await gradeService.updateGrade(session.userId, subjects, gradeId, dto));
  },

  // Elimina una nota
  async remove(req: Request, res: Response<DeleteGradeResponseDto>): Promise<void> {
    const { session } = res.locals as AuthLocals;
    const gradeId = validateGradeId(req.params.gradeId); // 400 si el ID no es UUID
    const subjects = await subjectService.getOwnedSubjects(session.userId);

    res.status(200).json(await gradeService.deleteGrade(session.userId, subjects, gradeId));
  },

  // Calcula el promedio de notas, con filtro opcional por semestre
  async average(req: Request, res: Response<GradesAverageResponseDto>): Promise<void> {
    const { session } = res.locals as AuthLocals;
    const filters = validateAverageQuery(req.query); // 400 si semester es inválido
    const subjects = await subjectService.getOwnedSubjects(session.userId);

    res.status(200).json(await gradeService.getAverage(session.userId, subjects, filters));
  },
};