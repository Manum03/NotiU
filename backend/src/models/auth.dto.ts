// Registro, login, cambio de contraseña y cierre de sesión ahora los maneja
// Firebase Authentication directamente desde la app movil

export interface MessageResponseDto {
  message: string;
}

export interface ErrorResponseDto {
  error: string;
  details?: string[];
}
