// dto para representar la informacion de un perfil de usuario y la estructura de datos que devuelve el servidor
export interface ProfileResponseDto {
  id: string;
  name: string;
  bio?: string;
  career: string;
  semester: number;
  university: string;
  avatarUrl?: string;
  interests: string[];
  stats: {
    subjects: number;
    connections: number;
  };
}

// dto para actualizar parcialmente la informacion de un perfil de usuario mediante una solicitud patch
export interface UpdateProfileDto {
  name?: string;
  bio?: string;
  career?: string;
  semester?: number;
  avatarUrl?: string;
  interests?: string[];
}

// dto para representar la respuesta del servidor despues de actualizar un perfil de usuario
export interface UpdateProfileResponseDto {
  message: string;
  profile: ProfileResponseDto;
}
