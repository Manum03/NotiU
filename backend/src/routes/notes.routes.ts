
// modulo de notas para gestionar las rutas de consulta creacion actualizacion y eliminacion de notas de los usuarios

import { Router } from "express";
import { noteController } from "../controllers/note.controller";
import { requireAuth } from "../middlewares/auth.middleware";

// configuracion del enrutador de notas
export const notesRouter = Router();

// middleware para proteger todas las rutas y permitir el acceso unicamente a usuarios autenticados
notesRouter.use(requireAuth);

// ruta para listar las notas del usuario autenticado
notesRouter.get("/", noteController.list);

// ruta para crear una nueva nota
notesRouter.post("/", noteController.create);

// ruta para actualizar una nota especifica mediante su identificador
notesRouter.patch("/:noteId", noteController.update);

// ruta para eliminar una nota especifica mediante su identificador
notesRouter.delete("/:noteId", noteController.remove);
