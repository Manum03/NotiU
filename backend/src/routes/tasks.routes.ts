
// modulo de tareas para gestionar las rutas de creacion consulta actualizacion finalizacion archivado restauracion y eliminacion de tareas de los usuarios

import { Router } from "express";
import { taskController } from "../controllers/task.controller";
import { requireAuth } from "../middlewares/auth.middleware";

// configuracion del enrutador de tareas
export const tasksRouter = Router();

// middleware para proteger todas las rutas y permitir el acceso unicamente a usuarios autenticados
tasksRouter.use(requireAuth);

// ruta para crear una nueva tarea
tasksRouter.post("/", taskController.create);

// ruta para listar todas las tareas del usuario autenticado
tasksRouter.get("/", taskController.list);

// ruta para obtener los detalles de una tarea especifica mediante su identificador
tasksRouter.get("/:taskId", taskController.get);

// ruta para actualizar la informacion de una tarea mediante su identificador
tasksRouter.patch("/:taskId", taskController.update);

// ruta para marcar una tarea como realizada
tasksRouter.patch("/:taskId/complete", taskController.complete);

// ruta para archivar una tarea y ocultarla del listado habitual
tasksRouter.patch("/:taskId/archive", taskController.archive);

// ruta para restaurar una tarea archivada
tasksRouter.patch("/:taskId/restore", taskController.restore);

// ruta para eliminar una tarea mediante su identificador
tasksRouter.delete("/:taskId", taskController.remove);
