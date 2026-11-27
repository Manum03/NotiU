// note.dto.ts - dtos de notas personales
// define los tipos de entrada y salida de la api de notas personales: listar, crear, actualizar y eliminar

// Listado (GET /api/notes)
export interface ListNotesFilters {
  subjectId?: string;
  tag?: string;
  search?: string;
  page: number;
  limit: number;
}

export interface NoteListItemDto {
  id: string;
  title: string;
  content: string;
  subjectId: string | null; // null si la nota no esta ligada a una materia
  tags: string[];
  isPinned: boolean; // true si la nota esta fijada
  updatedAt: string;
}

export interface ListNotesResponseDto {
  data: NoteListItemDto[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

// Creacion (POST /api/notes)
export interface CreateNoteDto {
  title: string;
  content: string;
  subjectId?: string;
  tags?: string[];
}

export interface CreateNoteResponseDto {
  message: string;
  note: {
    id: string;
    title: string;
    content: string;
    subjectId: string | null;
    tags: string[];
    createdAt: string;
  };
}

// Actualizacion (PATCH /api/notes/:noteId)
// todo es opcional: PATCH = actualizacion parcial. subjectId = null desvincula la materia
export interface UpdateNoteDto {
  title?: string;
  content?: string;
  subjectId?: string | null;
  tags?: string[];
  isPinned?: boolean;
}

export interface UpdateNoteResponseDto {
  message: string;
  note: {
    id: string;
    title: string;
    updatedAt: string;
  };
}

// Eliminacion (DELETE /api/notes/:noteId)
export interface DeleteNoteResponseDto {
  message: string;
  deletedId: string;
}