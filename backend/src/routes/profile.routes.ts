
// modulo de perfil para gestionar las rutas de consulta y actualizacion de la informacion personal del usuario autenticado

import { Router } from "express";
import { profileController } from "../controllers/profile.controller";
import { requireAuth } from "../middlewares/auth.middleware";

// configuracion del enrutador de perfil
export const profileRouter = Router();

// middleware para proteger todas las rutas y permitir el acceso unicamente a usuarios autenticados
profileRouter.use(requireAuth);

// ruta para obtener la informacion del perfil del usuario autenticado
profileRouter.get("/", profileController.get);

// ruta para actualizar la informacion del perfil del usuario autenticado
profileRouter.patch("/", profileController.update);
