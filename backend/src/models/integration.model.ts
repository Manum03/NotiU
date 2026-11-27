// integration.model.ts - modelo de integraciones
// define los proveedores (moodle y classroom), sus etiquetas y la estructura de una integracion guardada
import { NotificationSource } from "./notification.model";
import { TaskSource } from "./task.model";

// proveedores externos con los que se puede conectar el usuario
export const INTEGRATION_PROVIDERS = ["moodle", "classroom"] as const;
export type IntegrationProvider = (typeof INTEGRATION_PROVIDERS)[number];

// active: sincroniza normal · error: fallo la ultima vez (se reintenta)
// needs_reauth: el usuario debe volver a conectar (token revocado, url invalida)
export type IntegrationStatus = "active" | "error" | "needs_reauth";

// origen con el que se etiquetan las tareas de cada integracion
export const PROVIDER_SOURCE: Record<IntegrationProvider, TaskSource> = {
  moodle: "MOODLE",
  classroom: "CLASSROOM",
};

// origen con el que se etiquetan las notificaciones de cada integracion
export const PROVIDER_NOTIFICATION_SOURCE: Record<IntegrationProvider, NotificationSource> = {
  moodle: "MOODLE",
  classroom: "CLASSROOM",
};

// nombre visible de cada proveedor
export const PROVIDER_LABEL: Record<IntegrationProvider, string> = {
  moodle: "Moodle",
  classroom: "Google Classroom",
};

// resumen de una sincronizacion
export interface SyncStats {
  total: number; // tareas encontradas en el proveedor
  created: number; // tareas nuevas
  updated: number; // tareas que cambiaron
  notified: number; // notificaciones enviadas
}

// documento 'integrations/{userId}_{provider}'
export interface Integration {
  id: string;
  userId: string;
  provider: IntegrationProvider;
  status: IntegrationStatus;
  secret: string; // CIFRADO: url privada ical (moodle) o refresh token (classroom)
  displayName: string; // host de moodle o correo de google, para mostrar en la app
  lastSyncAt: Date | null; // ultimo intento de sincronizacion
  lastSuccessAt: Date | null; // ultima sincronizacion exitosa
  lastError: string | null;
  lastStats: SyncStats | null;
  createdAt: Date;
  updatedAt: Date;
}