
// modulo de notificaciones para gestionar las rutas de consulta marcado de notificaciones como leidas y envio de notificaciones de prueba a los usuarios

import { Router } from "express";
import { notificationsController } from "../controllers/notifications.controller";
import { requireAuth } from "../middlewares/auth.middleware";

// configuracion del enrutador de notificaciones
export const notificationsRouter = Router();

// middleware para proteger todas las rutas y permitir el acceso unicamente a usuarios autenticados
notificationsRouter.use(requireAuth);

// ruta para listar las notificaciones del usuario autenticado
notificationsRouter.get("/", notificationsController.list);

// ruta para marcar todas las notificaciones como leidas
notificationsRouter.post("/read-all", notificationsController.markAllRead);

// ruta para enviar una notificacion de prueba al usuario autenticado
notificationsRouter.post("/test", notificationsController.test);

// ruta para marcar una notificacion especifica como leida mediante su identificador
notificationsRouter.patch("/:notificationId/read", notificationsController.markRead);
