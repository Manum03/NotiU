// note.model.ts - modelo de notas personales
// define la estructura de una nota (apunte) guardada por el usuario

// una nota personal del usuario
export interface Note {
  id: string;
  userId: string; // autor del apunte: solo el puede editarlo o eliminarlo
  title: string;
  content: string;
  subjectId: string | null; // materia opcional, queda en null si la materia se elimina
  tags: string[];
  isPinned: boolean; // true si la nota esta fijada
  createdAt: Date;
  updatedAt: Date;
}
