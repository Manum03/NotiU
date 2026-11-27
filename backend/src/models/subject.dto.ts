// archivo de dto para definir las estructuras de datos de creacion consulta actualizacion y eliminacion de materias y sus horarios

import {
  ScheduleBlock,
  Subject,
  SubjectStatus,
  SubjectPriority,
  SubjectReminder,
  ActivityType,
} from "./subject.model";

// estructura de datos para recibir la informacion necesaria al crear una materia
export interface CreateSubjectDto {
  name: string;
  code: string;
  credits: number;
  semester: number;
  teacher?: string;
  color?: string;
  schedule?: ScheduleBlock[];
  status?: SubjectStatus;
  priority?: SubjectPriority;
  description?: string;
  dueDate?: string | null;
  dueTime?: string | null;
  activityType?: ActivityType | null;
  reminder?: SubjectReminder;
  notes?: string;
  progress?: number;
}

// tipo de respuesta con la informacion de una materia sin incluir el usuario ni la fecha de creacion
export type SubjectResponseDto = Omit<Subject, "userId" | "createdAt">;

// estructura de datos para devolver la respuesta al crear una materia
export interface CreateSubjectResponseDto {
  message: string;
  subject: SubjectResponseDto;
}

// estructura de datos para definir los filtros de busqueda y consulta de materias
export interface ListSubjectsFilters {
  semester?: number;
  status?: SubjectStatus;
  priority?: SubjectPriority;
  search?: string;
}

// estructura de datos que define la informacion de una materia en el listado
export interface SubjectListItemDto {
  id: string;
  name: string;
  code: string;
  credits: number;
  semester: number;
  status: SubjectStatus;
  priority: SubjectPriority;
  teacher: string;
  color: string;
  currentAverage: number;
  progress: number;
  dueDate: string | null;
  dueTime: string | null;
  activityType: ActivityType | null;
  reminder: SubjectReminder;
}

// estructura de datos para devolver el listado de materias y su cantidad total
export interface ListSubjectsResponseDto {
  data: SubjectListItemDto[];
  total: number;
}

// estructura de datos para mostrar el resumen de las calificaciones de una materia
export interface GradesSummaryDto {
  count: number;
  totalWeight: number;
  weightedAverage: number;
}

// estructura de datos para mostrar los detalles de una materia junto con el resumen de sus calificaciones
export interface SubjectDetailDto extends SubjectResponseDto {
  room: string;
  gradesSummary: GradesSummaryDto;
}

// estructura de datos para recibir la informacion que se desea actualizar de una materia
export interface UpdateSubjectDto {
  name?: string;
  code?: string;
  credits?: number;
  semester?: number;
  teacher?: string;
  color?: string;
  schedule?: ScheduleBlock[];
  status?: SubjectStatus;
  priority?: SubjectPriority;
  description?: string;
  dueDate?: string | null;
  dueTime?: string | null;
  activityType?: ActivityType | null;
  reminder?: SubjectReminder;
  notes?: string;
  progress?: number;
}

// estructura de datos para devolver la respuesta al actualizar una materia
export interface UpdateSubjectResponseDto {
  message: string;
  subject: SubjectResponseDto;
}

// estructura de datos para definir una sesion del horario de una materia
export interface ScheduleSessionDto {
  day: ScheduleBlock["day"];
  startTime: string;
  endTime: string;
  room: string;
}

// estructura de datos para devolver el horario de una materia con sus respectivas sesiones
export interface SubjectScheduleDto {
  subjectId: string;
  subjectName: string;
  sessions: ScheduleSessionDto[];
}

// estructura de datos para devolver la respuesta al eliminar una materia
export interface DeleteSubjectResponseDto {
  message: string;
  deletedId: string;
  deletedGrades: number; // cantidad de notas eliminadas junto con la materia
}
