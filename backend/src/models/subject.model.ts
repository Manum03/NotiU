// archivo de modelo para definir los tipos enumeraciones y estructuras de datos de las materias sus estados prioridades actividades horarios y recordatorios

// constantes que definen los estados disponibles para una materia
export const SUBJECT_STATUSES = [
  "cursando",
  "aprobada",
  "pendiente",
] as const;

// tipo que representa los estados permitidos para una materia
export type SubjectStatus = (typeof SUBJECT_STATUSES)[number];

// constantes que definen los niveles de prioridad de una materia
export const SUBJECT_PRIORITIES = [
  "alta",
  "media",
  "baja",
  "sin_fecha",
] as const;

// tipo que representa las prioridades permitidas para una materia
export type SubjectPriority = (typeof SUBJECT_PRIORITIES)[number];

// constantes que definen los tipos de actividades academicas disponibles
export const ACTIVITY_TYPES = [
  "tarea",
  "trabajo",
  "examen",
  "proyecto",
  "lectura",
  "otro",
] as const;

// tipo que representa las categorias de actividades academicas permitidas
export type ActivityType = (typeof ACTIVITY_TYPES)[number];

// constantes que definen los dias de la semana disponibles para los horarios
export const WEEK_DAYS = [
  "Lunes",
  "Martes",
  "Miércoles",
  "Jueves",
  "Viernes",
  "Sábado",
  "Domingo",
] as const;

// tipo que representa los dias permitidos para programar las clases
export type WeekDay = (typeof WEEK_DAYS)[number];

// estructura de datos que define un bloque de horario de una materia
export interface ScheduleBlock {
  day: WeekDay;
  startTime: string;
  endTime: string;
  room?: string;
}

// estructura de datos que define la configuracion de los recordatorios de una materia
export interface SubjectReminder {
  enabled: boolean;
  dateTime?: string;
}

// estructura principal que define la informacion y propiedades de una materia
export interface Subject {
  id: string;
  userId: string;

  name: string;
  code: string;
  credits: number;
  semester: number;
  teacher: string;
  color: string;

  status: SubjectStatus;
  priority: SubjectPriority;

  description: string;
  dueDate: string | null;
  dueTime: string | null;
  activityType: ActivityType | null;

  reminder: SubjectReminder;
  notes: string;
  progress: number;

  schedule: ScheduleBlock[];
  createdAt: Date;
}
