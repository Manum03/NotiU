// rutas de autenticacion para consultar la informacion del usuario y administrar el listado de usuarios

import { Router } from "express";
import { authController } from "../controllers/auth.controller";
import { requireAuth, requireRole } from "../middlewares/auth.middleware";

// enrutador de autenticacion y configuracion de las rutas relacionadas con los usuarios

export const authRouter = Router();

// ruta para obtener la informacion del usuario autenticado
authRouter.get("/me", requireAuth, authController.me);

// ruta para listar los usuarios y restringir el acceso exclusivamente a los administradores
authRouter.get("/users", requireAuth, requireRole("admin"), authController.listUsers);
