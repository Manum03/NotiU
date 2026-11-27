
// modulo de calificaciones para gestionar las rutas de consulta actualizacion eliminacion y calculo de promedios de las calificaciones de los usuarios

import { Router } from "express";
import { gradeController } from "../controllers/grade.controller";
import { requireAuth } from "../middlewares/auth.middleware";

// configuracion del enrutador de calificaciones
export const gradesRouter = Router();

// middleware para proteger todas las rutas y permitir el acceso unicamente a usuarios autenticados
gradesRouter.use(requireAuth);

// ruta para listar las calificaciones del usuario autenticado
gradesRouter.get("/", gradeController.list);

// ruta para calcular y obtener el promedio de las calificaciones
gradesRouter.get("/average", gradeController.average);

// ruta para actualizar una calificacion especifica mediante su identificador
gradesRouter.patch("/:gradeId", gradeController.update);

// ruta para eliminar una calificacion especifica mediante su identificador
gradesRouter.delete("/:gradeId", gradeController.remove);
