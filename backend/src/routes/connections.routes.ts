// modulo de conexiones para gestionar las rutas de consulta de contactos envio y respuesta de solicitudes y eliminacion de conexiones entre usuarios

import { Router } from "express";
import { connectionController } from "../controllers/connection.controller";
import { requireAuth } from "../middlewares/auth.middleware";

// configuracion del enrutador de conexiones
export const connectionsRouter = Router();

// middleware para proteger todas las rutas y permitir el acceso unicamente a usuarios autenticados
connectionsRouter.use(requireAuth);

// ruta para listar las conexiones del usuario autenticado
connectionsRouter.get("/", connectionController.list);

// ruta para enviar una solicitud de conexion a otro usuario
connectionsRouter.post("/requests", connectionController.createRequest);

// ruta para aceptar o rechazar una solicitud de conexion
connectionsRouter.patch("/requests/:requestId", connectionController.respondRequest);

// ruta para eliminar una conexion existente
connectionsRouter.delete("/:connectionId", connectionController.remove);
