
// modulo de grupos de estudio para gestionar las rutas de consulta creacion ingreso y salida de grupos de estudio entre usuarios de la plataforma

import { Router } from "express";
import { studyGroupController } from "../controllers/study-group.controller";
import { requireAuth } from "../middlewares/auth.middleware";

// configuracion del enrutador de grupos de estudio
export const studyGroupsRouter = Router();

// middleware para proteger todas las rutas y permitir el acceso unicamente a usuarios autenticados
studyGroupsRouter.use(requireAuth);

// ruta para listar los grupos de estudio disponibles
studyGroupsRouter.get("/", studyGroupController.list);

// ruta para obtener los detalles de un grupo de estudio mediante su identificador
studyGroupsRouter.get("/:groupId", studyGroupController.get);

// ruta para crear un nuevo grupo de estudio
studyGroupsRouter.post("/", studyGroupController.create);

// ruta para permitir que el usuario autenticado se una a un grupo de estudio
studyGroupsRouter.post("/:groupId/join", studyGroupController.join);

// ruta para permitir que el usuario autenticado salga de un grupo de estudio
studyGroupsRouter.delete("/:groupId/leave", studyGroupController.leave);
