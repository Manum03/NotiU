// dto de configuracion del usuario para definir las estructuras de datos utilizadas al consultar y actualizar sus preferencias
import { Settings } from "./settings.model";

// dto para representar la respuesta del servidor con la configuracion actual del usuario
export type SettingsResponseDto = Settings;

// dto para actualizar parcialmente la configuracion del usuario y sus grupos de preferencias mediante una solicitud patch
export interface UpdateSettingsDto {
  theme?: Settings["theme"];
  notifications?: Partial<Settings["notifications"]>;
  reminders?: Partial<Settings["reminders"]>;
  privacy?: Partial<Settings["privacy"]>;
}

// dto para representar la respuesta del servidor despues de actualizar la configuracion del usuario
export interface UpdateSettingsResponseDto {
  message: string;
  settings: Settings;
}
