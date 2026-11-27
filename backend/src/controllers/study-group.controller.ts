//study-group.controller.ts - Controlador de grupos de estudio
// Lista y consulta grupos, crea nuevos y permite al usuario unirse o salirse de ellos

import { Request, Response } from "express";
import { AuthLocals } from "../middlewares/auth.middleware";
import {
  CreateStudyGroupResponseDto,
  JoinStudyGroupResponseDto,
  LeaveStudyGroupResponseDto,
  ListStudyGroupsResponseDto,
  StudyGroupDetailDto,
} from "../models/study-group.dto";
import { studyGroupService } from "../services/study-group.service";
import {
  validateCreateStudyGroup,
  validateListStudyGroupsQuery,
  validateUuidParam,
} from "../utils/validators";

export const studyGroupController = {
  // Lista los grupos de estudio, con filtros opcionales
  async list(req: Request, res: Response<ListStudyGroupsResponseDto>): Promise<void> {
    const { session } = res.locals as AuthLocals;
    const filters = validateListStudyGroupsQuery(req.query); // valida los query params

    res.status(200).json(await studyGroupService.listGroups(session.userId, filters));
  },

  // Devuelve el detalle de un grupo
  async get(req: Request, res: Response<StudyGroupDetailDto>): Promise<void> {
    const groupId = validateUuidParam(req.params.groupId, "groupId"); // 400 si el ID no es UUID

    res.status(200).json(await studyGroupService.getGroup(groupId));
  },

  // Crea un grupo de estudio nuevo
  async create(req: Request, res: Response<CreateStudyGroupResponseDto>): Promise<void> {
    const { session } = res.locals as AuthLocals;
    const dto = validateCreateStudyGroup(req.body); // valida y filtra el body

    res.status(201).json(await studyGroupService.createGroup(session.userId, dto));
  },

  // Une al usuario a un grupo
  async join(req: Request, res: Response<JoinStudyGroupResponseDto>): Promise<void> {
    const { session } = res.locals as AuthLocals;
    const groupId = validateUuidParam(req.params.groupId, "groupId"); // 400 si el ID no es UUID

    res.status(200).json(await studyGroupService.joinGroup(session.userId, groupId));
  },

  // Saca al usuario de un grupo
  async leave(req: Request, res: Response<LeaveStudyGroupResponseDto>): Promise<void> {
    const { session } = res.locals as AuthLocals;
    const groupId = validateUuidParam(req.params.groupId, "groupId"); // 400 si el ID no es UUID

    res.status(200).json(await studyGroupService.leaveGroup(session.userId, groupId));
  },
};