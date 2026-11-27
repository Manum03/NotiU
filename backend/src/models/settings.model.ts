// modelo de configuracion del usuario que define los temas disponibles las preferencias de notificaciones los recordatorios y las opciones de privacidad
import { config } from "../config/env";

// temas visuales disponibles para la aplicacion
export const THEMES = ["light", "dark", "system"] as const;
export type Theme = (typeof THEMES)[number];

// limites para controlar la cantidad y el tiempo de anticipacion de los recordatorios configurables por el usuario
export const MAX_REMINDER_OFFSETS = 5;
export const MIN_REMINDER_OFFSET_MINUTES = 5;
export const MAX_REMINDER_OFFSET_MINUTES = 7 * 24 * 60;

// interfaz que define la estructura de las preferencias de configuracion de un usuario
export interface Settings {
  theme: Theme;
  notifications: {
    email: boolean;
    push: boolean;
    studyReminders: boolean;
  };
  reminders: {
    offsetsMinutes: number[];
  };
  privacy: {
    showProfileToPeers: boolean;
  };
}

// funcion que genera una nueva configuracion predeterminada para evitar modificaciones en objetos compartidos
export const createDefaultSettings = (): Settings => ({
  theme: "system",
  notifications: { email: true, push: true, studyReminders: false },
  reminders: { offsetsMinutes: [...config.defaultReminderOffsetsMinutes] },
  privacy: { showProfileToPeers: true },
});
