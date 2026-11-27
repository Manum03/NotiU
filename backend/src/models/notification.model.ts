// define los tipos y la estructura de las notificaciones del sistema

export type NotificationCategory = "URGENT" | "INFORMATIVE";
export type NotificationSource = "MOODLE" | "CLASSROOM" | "SYSTEM";

// define el tipo de evento que origina la notificacion
export type NotificationKind =
  | "NEW_TASK"
  | "DUE_DATE_CHANGED"
  | "REMINDER"
  | "SYNC_SUMMARY"
  | "SYSTEM";

// establece las categorias disponibles para las notificaciones
export const NOTIFICATION_CATEGORIES: NotificationCategory[] = [
  "URGENT",
  "INFORMATIVE",
];

// define la estructura de una notificacion y sus datos asociados
export interface Notification {
  id: string;
  userId: string;
  title: string;
  body: string;
  category: NotificationCategory;
  source: NotificationSource;
  kind: NotificationKind;
  taskId: string | null;
  externalId: string | null;
  payload: Record<string, unknown> | null;
  sourcePublishedAt: Date | null;
  readAt: Date | null;
  createdAt: Date;
}