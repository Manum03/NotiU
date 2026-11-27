// archivo de dto para definir las estructuras de datos de creacion actualizacion consulta y respuesta de tareas incluyendo sus estados prioridades subtareas e integraciones externas

import {
  TaskPriority,
  TaskSource,
  TaskStatus,
  TaskType,
  TaskSubtask,
} from "./task.model";

// estructura de datos para recibir la informacion necesaria al crear una tarea
export interface CreateTaskDto {
  title: string;
  description?: string;
  type: TaskType;
  priority: TaskPriority;
  subjectId?: string | null;
  dueDate?: string | null;
  dueTime?: string | null;
  subtasks?: TaskSubtask[];
}

// estructura de datos para recibir la informacion que se desea actualizar de una tarea
// en tareas importadas de moodle o classroom algunos campos son definidos por la plataforma y pueden sobrescribirse durante la sincronizacion
export interface UpdateTaskDto {
  title?: string;
  description?: string;
  type?: TaskType;
  status?: TaskStatus;
  priority?: TaskPriority;
  subjectId?: string | null;
  dueDate?: string | null;
  dueTime?: string | null;
  subtasks?: TaskSubtask[];
}

// estructura de datos para devolver la informacion completa de una tarea incluyendo su estado y datos de integracion
export interface TaskResponseDto {
  id: string;
  title: string;
  description: string;
  type: TaskType;
  status: TaskStatus;
  priority: TaskPriority;
  subjectId: string | null;
  dueDate: string | null;
  dueTime: string | null;
  subtasks: TaskSubtask[];
  progress: number;
  createdAt: Date;
  updatedAt: Date;
  completedAt: Date | null;
  archivedAt: Date | null;
  isArchived: boolean;

  // propiedades que contienen la informacion de las integraciones externas de la tarea
  source: TaskSource;
  courseName: string | null;
  url: string | null;
  dueAt: string | null; // fecha y hora exactas de vencimiento en formato iso
  isOverdue: boolean;
}

// estructura de datos para definir los filtros de busqueda y consulta de tareas
export interface TaskListQueryDto {
  status?: TaskStatus;
  type?: TaskType;
  priority?: TaskPriority;
  subjectId?: string;
  dueDate?: string;
  search?: string;
  source?: TaskSource;
  archived?: boolean; // permite consultar tareas archivadas o no archivadas
}

// estructura de datos para devolver el listado de tareas y su cantidad total
export interface TaskListResponseDto {
  tasks: TaskResponseDto[];
  total: number;
}
