
// modulo de configuraciones para gestionar las rutas de consulta y actualizacion de las preferencias y ajustes del usuario autenticado

import { Router } from "express";
import { settingsController } from "../controllers/settings.controller";
import { requireAuth } from "../middlewares/auth.middleware";

// configuracion del enrutador de ajustes
export const settingsRouter = Router();

// middleware para proteger todas las rutas y permitir el acceso unicamente a usuarios autenticados
settingsRouter.use(requireAuth);

// ruta para obtener las configuraciones del usuario autenticado
settingsRouter.get("/", settingsController.get);

// ruta para actualizar las configuraciones del usuario autenticado
settingsRouter.patch("/", settingsController.update);
