import express from "express";
import path from "node:path";
import { errorHandler, notFoundHandler } from "./middlewares/error.middleware";
import { authRouter } from "./routes/auth.routes";
import { notificationsRouter } from "./routes/notifications.routes";
import { profileRouter } from "./routes/profile.routes";
import { settingsRouter } from "./routes/settings.routes";
import { subjectsRouter } from "./routes/subjects.routes";
import { gradesRouter } from "./routes/grades.routes";
import { notesRouter } from "./routes/notes.routes";
import { peersRouter } from "./routes/peers.routes";
import { connectionsRouter } from "./routes/connections.routes";
import { studyGroupsRouter } from "./routes/study-groups.routes";
import { tipsRouter } from "./routes/tips.routes";
import { tasksRouter } from "./routes/tasks.routes";
import { integrationsRouter } from "./routes/integrations.routes";
import { devicesRouter } from "./routes/devices.routes";

// configuracion principal de express y registro de rutas de la api
// sirve para inicializar el servidor configurar los middlewares y centralizar los endpoints

export const app = express();

// permite recibir y procesar peticiones con datos en formato json
app.use(express.json());

// sirve los archivos estaticos del frontend de prueba desde la carpeta public
app.use(express.static(path.join(__dirname, "..", "public")));

// endpoint para comprobar que el servidor esta funcionando correctamente
app.get("/api/health", (_req, res) => {
  res.json({ status: "ok" });
});

// rutas para autenticacion y gestion de sesiones
app.use("/api/auth", authRouter);

// rutas para gestionar las notificaciones del usuario
app.use("/api/notifications", notificationsRouter);

// rutas para consultar y actualizar el perfil del usuario
app.use("/api/profile", profileRouter);

// rutas para gestionar las preferencias y configuraciones del usuario
app.use("/api/settings", settingsRouter);

// rutas para crear consultar actualizar y eliminar materias
app.use("/api/subjects", subjectsRouter);

// rutas para gestionar las tareas academicas
app.use("/api/tasks", tasksRouter);

// rutas para registrar y consultar las calificaciones
app.use("/api/grades", gradesRouter);

// rutas para crear consultar y modificar apuntes
app.use("/api/notes", notesRouter);

// rutas para buscar y consultar otros usuarios
app.use("/api/peers", peersRouter);

// rutas para gestionar las solicitudes de conexion entre usuarios
app.use("/api/connections", connectionsRouter);

// rutas para crear consultar y gestionar grupos de estudio
app.use("/api/study-groups", studyGroupsRouter);

// rutas para consultar y guardar consejos de estudio
app.use("/api/tips", tipsRouter);

// rutas para integrar plataformas externas como moodle y classroom
app.use("/api/integrations", integrationsRouter);

// rutas para registrar y gestionar dispositivos y notificaciones push
app.use("/api/devices", devicesRouter);

// middleware para gestionar las rutas que no existen
app.use(notFoundHandler);

// middleware para capturar y responder los errores de la aplicacion
app.use(errorHandler);