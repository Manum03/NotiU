
// modulo de tipos y errores de conectores para definir la estructura comun de las integraciones educativas y gestionar los errores durante la sincronizacion de tareas

import { IntegrationProvider } from "../../models/integration.model";
import { ExternalTask, TaskSource } from "../../models/task.model";

// estructura del contexto de conexion y datos necesarios para identificar al usuario y acceder a la plataforma externa
export interface ConnectorContext {
  userId: string;
  secret: string;
}

// interfaz de los conectores de tareas y propiedades y metodos que debe implementar cada plataforma externa
export interface TaskConnector {
  provider: IntegrationProvider;
  source: TaskSource;
  fetchTasks(ctx: ConnectorContext): Promise<ExternalTask[]>;
}

// clase de error de reautenticacion para indicar que el usuario debe volver a conectar su integracion
export class ReauthRequiredError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ReauthRequiredError";
  }
}

// clase de error de conexion para comunicar problemas de las integraciones mediante mensajes comprensibles para el usuario
export class ConnectorError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ConnectorError";
  }
}
