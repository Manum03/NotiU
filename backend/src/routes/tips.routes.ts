
// modulo de consejos para gestionar las rutas de consulta listado de etiquetas visualizacion de detalles y administracion de consejos guardados en favoritos

import { Router } from "express";
import { tipController } from "../controllers/tip.controller";
import { requireAuth } from "../middlewares/auth.middleware";

// configuracion del enrutador de consejos
export const tipsRouter = Router();

// middleware para proteger todas las rutas y permitir el acceso unicamente a usuarios autenticados
tipsRouter.use(requireAuth);

// ruta para listar los consejos disponibles
tipsRouter.get("/", tipController.list);

// ruta para listar las etiquetas disponibles antes de definir rutas con parametros para evitar conflictos de identificadores
tipsRouter.get("/tags", tipController.listTags);

// ruta para obtener los detalles de un consejo mediante su identificador
tipsRouter.get("/:tipId", tipController.get);

// ruta para guardar un consejo en la lista de favoritos del usuario autenticado
tipsRouter.post("/:tipId/save", tipController.save);

// ruta para eliminar un consejo de la lista de favoritos del usuario autenticado
tipsRouter.delete("/:tipId/save", tipController.unsave);
