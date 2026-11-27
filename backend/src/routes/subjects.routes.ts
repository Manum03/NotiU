
// modulo de asignaturas para gestionar las rutas de creacion consulta actualizacion y eliminacion de materias asi como sus horarios calificaciones y progreso academico

import { Router } from "express";
import { gradeController } from "../controllers/grade.controller";
import { subjectController } from "../controllers/subject.controller";
import { requireAuth } from "../middlewares/auth.middleware";

// configuracion del enrutador de asignaturas
export const subjectsRouter = Router();

// middleware para proteger todas las rutas y permitir el acceso unicamente a usuarios autenticados
subjectsRouter.use(requireAuth);

// ruta para crear una nueva asignatura
subjectsRouter.post("/", subjectController.create);

// ruta para listar las asignaturas del usuario autenticado
subjectsRouter.get("/", subjectController.list);

// ruta para obtener los detalles de una asignatura mediante su identificador
subjectsRouter.get("/:subjectId", subjectController.get);

// ruta para actualizar la informacion de una asignatura mediante su identificador
subjectsRouter.patch("/:subjectId", subjectController.update);

// ruta para obtener el horario de una asignatura especifica
subjectsRouter.get("/:subjectId/schedule", subjectController.getSchedule);

// ruta para registrar una nueva calificacion en una asignatura especifica
subjectsRouter.post("/:subjectId/grades", gradeController.create);

// ruta para listar las calificaciones de una asignatura especifica
subjectsRouter.get("/:subjectId/grades", gradeController.listBySubject);

// ruta para consultar el progreso academico de una asignatura especifica
subjectsRouter.get("/:subjectId/progress", gradeController.getProgress);

// ruta para eliminar una asignatura mediante su identificador
subjectsRouter.delete("/:subjectId", subjectController.remove);
