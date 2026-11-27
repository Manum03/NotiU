// roles disponibles para los usuarios y tipo que define los permisos segun su funcion en la plataforma

export type UserRole = "student" | "teacher" | "admin";

// estructura de los usuarios y propiedades necesarias para almacenar su informacion dentro de la plataforma
export interface User {
  id: string;
  name: string;
  email: string;
  photoUrl: string | null;
  role: UserRole;
  createdAt: Date;
}

// tipo de usuario publico que permite utilizar la misma estructura de usuario para compartir informacion
export type PublicUser = User;

// funcion para convertir un usuario en su version publica y devolver una copia de sus propiedades
export const toPublicUser = (user: User): PublicUser => ({ ...user });
