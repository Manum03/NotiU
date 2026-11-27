// estados disponibles para las tareas y tipo que define sus valores permitidos

export const TASK_STATUSES = [
  "pendiente",
  "en_curso",
  "realizada",
] as const;

export type TaskStatus = (typeof TASK_STATUSES)[number];

// prioridades disponibles para las tareas y tipo que define sus valores permitidos
export const TASK_PRIORITIES = [
  "baja",
  "media",
  "alta",
] as const;

export type TaskPriority = (typeof TASK_PRIORITIES)[number];

// tipos de elementos que se pueden crear y tipo que define sus valores permitidos
export const TASK_TYPES = [
  "tarea",
  "recordatorio",
  "nota",
] as const;

export type TaskType = (typeof TASK_TYPES)[number];

// origenes de las tareas y tipo que identifica de donde provienen
export const TASK_SOURCES = [
  "MANUAL",
  "MOODLE",
  "CLASSROOM",
] as const;

export type TaskSource = (typeof TASK_SOURCES)[number];

// estados reportados por las plataformas externas y tipo que permite identificar el estado de entrega
export type PlatformStatus = "pending" | "submitted" | "unknown";

// estructura de las subtareas y propiedades necesarias para identificarlas y controlar su cumplimiento
export interface TaskSubtask {
  id: string;
  title: string;
  completed: boolean;
}

// estructura principal de las tareas y propiedades necesarias para almacenar y administrar su informacion
export interface Task {
  id: string;
  userId: string; // uid del usuario en firebase
  title: string;
  description: string;
  type: TaskType;
  status: TaskStatus;
  priority: TaskPriority;
  subjectId: string | null;
  dueDate: string | null; // fecha limite en formato yyyy-mm-dd y hora de colombia
  dueTime: string | null; // hora limite en formato hh:mm o null si no tiene una hora especifica
  subtasks: TaskSubtask[];
  createdAt: Date;
  updatedAt: Date;
  completedAt: Date | null;
  archivedAt: Date | null; // fecha en la que el estudiante archivo la tarea

  // integraciones con moodle y classroom para identificar las tareas importadas desde otras plataformas
  source: TaskSource;
  externalId: string | null; // identificador del evento ical o de la actividad de classroom
  courseName: string | null; // nombre del curso en la plataforma de origen
  url: string | null; // enlace para abrir la actividad en la plataforma
  platformStatus: PlatformStatus;
}

// estructura de las tareas externas y propiedades normalizadas que devuelve cada conector antes de guardarlas
export interface ExternalTask {
  externalId: string;
  title: string;
  description: string | null;
  courseName: string | null;
  url: string | null;
  dueAt: Date | null;
  allDay: boolean;
  platformStatus: PlatformStatus;
}
