
// modulo de integraciones para gestionar la vinculacion sincronizacion consulta y desconexion de plataformas educativas externas como moodle y classroom

import { Router } from "express";
import { integrationController } from "../controllers/integration.controller";
import { requireAuth } from "../middlewares/auth.middleware";

// configuracion del enrutador de integraciones
export const integrationsRouter = Router();

// middleware para proteger todas las rutas y permitir el acceso unicamente a usuarios autenticados
integrationsRouter.use(requireAuth);

// ruta para listar las plataformas externas vinculadas al usuario autenticado
integrationsRouter.get("/", integrationController.list);

// ruta para conectar una cuenta de moodle con la plataforma
integrationsRouter.put("/moodle", integrationController.connectMoodle);

// ruta para conectar una cuenta de classroom con la plataforma
integrationsRouter.post("/classroom", integrationController.connectClassroom);

// ruta para sincronizar los datos de una plataforma externa mediante su proveedor
integrationsRouter.post("/:provider/sync", integrationController.sync);

// ruta para desconectar una plataforma externa mediante su proveedor
integrationsRouter.delete("/:provider", integrationController.disconnect);
