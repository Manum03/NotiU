// dto de grupos de estudio para definir las estructuras de datos utilizadas al listar consultar crear unirse y salir de grupos de estudio
import { StudyGroupRole } from "./study-group.model";

// dto para definir los filtros disponibles al consultar el listado de grupos de estudio
export interface ListStudyGroupsFilters {
  subject?: string;
  search?: string;
  onlyMine?: boolean;
}

// dto para representar la informacion resumida de cada grupo de estudio en el listado
export interface StudyGroupListItemDto {
  id: string;
  name: string;
  subjectName: string;
  membersCount: number;
  maxMembers: number;
  availableSpots: number;
  nextSession?: string;
  isMember: boolean;
}

// dto para representar la respuesta del servidor al consultar el listado de grupos de estudio
export interface ListStudyGroupsResponseDto {
  data: StudyGroupListItemDto[];
}

// dto para representar la informacion basica de un integrante de un grupo de estudio
export interface StudyGroupMemberDto {
  id: string;
  name: string;
  role: StudyGroupRole;
}

// dto para representar la informacion completa de un grupo de estudio y sus integrantes
export interface StudyGroupDetailDto {
  id: string;
  name: string;
  description: string;
  subjectName: string;
  creatorId: string;
  maxMembers: number;
  schedule?: string;
  members: StudyGroupMemberDto[];
  meetingLink?: string;
}

// dto para definir los datos necesarios para crear un nuevo grupo de estudio
export interface CreateStudyGroupDto {
  name: string;
  subjectName: string;
  description: string;
  maxMembers: number;
  schedule?: string;
  meetingLink?: string;
}

// dto para representar la respuesta del servidor despues de crear un grupo de estudio
export interface CreateStudyGroupResponseDto {
  message: string;
  group: {
    id: string;
    name: string;
    subjectName: string;
    membersCount: number;
  };
}

// dto para representar la respuesta del servidor cuando un usuario se une a un grupo de estudio
export interface JoinStudyGroupResponseDto {
  message: string;
  groupId: string;
  membersCount: number;
}

// dto para representar la respuesta del servidor cuando un usuario abandona un grupo de estudio
export interface LeaveStudyGroupResponseDto {
  message: string;
  groupId: string;
}
