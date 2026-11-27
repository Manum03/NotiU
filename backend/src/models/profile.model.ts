// interfaz que define la estructura de un perfil de usuario y los datos academicos y personales que almacena
export interface Profile {
  userId: string;
  bio?: string;
  career: string;
  semester: number;
  university: string;
  avatarUrl?: string;
  interests: string[];
}
