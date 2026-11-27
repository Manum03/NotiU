
// modulo de compañeros para gestionar las rutas de consulta y listado de otros usuarios disponibles como contactos dentro de la plataforma

import { Router } from "express";
import { connectionController } from "../controllers/connection.controller";
import { requireAuth } from "../middlewares/auth.middleware";

// configuracion del enrutador de compañeros
export const peersRouter = Router();

// middleware para proteger todas las rutas y permitir el acceso unicamente a usuarios autenticados
peersRouter.use(requireAuth);

// ruta para listar los compañeros disponibles para el usuario autenticado
peersRouter.get("/", connectionController.listPeers);
