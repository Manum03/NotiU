// constantes para definir la cantidad minima y maxima de integrantes de un grupo de estudio
export const MIN_GROUP_MEMBERS = 2;
export const MAX_GROUP_MEMBERS = 50;

// roles que puede tener un integrante dentro de un grupo de estudio
export type StudyGroupRole = "admin" | "member";

// estructura de datos que define la informacion de un integrante del grupo de estudio
export interface StudyGroupMember {
  userId: string;
  role: StudyGroupRole;
  joinedAt: Date;
}

// estructura de datos que define un grupo de estudio y su informacion principal
export interface StudyGroup {
  id: string;
  name: string;
  description: string;
  subjectName: string;
  creatorId: string;
  maxMembers: number;
  schedule?: string; // horario de reunion del grupo en formato de texto libre
  meetingLink?: string;
  members: StudyGroupMember[]; // lista de integrantes ordenada por antiguedad
  createdAt: Date;
}
