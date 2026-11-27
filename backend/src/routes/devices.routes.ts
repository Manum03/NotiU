
// modulo de dispositivos para gestionar el registro y la eliminacion de dispositivos asociados a los usuarios para recibir notificaciones

import { Router } from "express";
import { deviceController } from "../controllers/device.controller";
import { requireAuth } from "../middlewares/auth.middleware";

// configuracion del enrutador de dispositivos
export const devicesRouter = Router();

// middleware para proteger todas las rutas y permitir el acceso unicamente a usuarios autenticados
devicesRouter.use(requireAuth);

// ruta para registrar un dispositivo y asociarlo al usuario autenticado
devicesRouter.post("/", deviceController.register);

// ruta para eliminar el registro de un dispositivo mediante el token enviado en el cuerpo de la solicitud
devicesRouter.delete("/", deviceController.unregister);
