// servicio de ajustes que permite consultar y actualizar las preferencias del usuario

import { db } from "../config/firebase";
import {
  SettingsResponseDto,
  UpdateSettingsDto,
  UpdateSettingsResponseDto,
} from "../models/settings.dto";
import { Settings, createDefaultSettings } from "../models/settings.model";

// coleccion de ajustes en firestore
const settingsCol = db.collection("settings");

// combina los ajustes guardados con los valores por defecto
const withDefaults = (stored: Partial<Settings> | undefined): Settings => {
  const d = createDefaultSettings();

  return {
    theme: stored?.theme ?? d.theme,
    notifications: { ...d.notifications, ...stored?.notifications },
    reminders: { ...d.reminders, ...stored?.reminders },
    privacy: { ...d.privacy, ...stored?.privacy },
  };
};

export const settingsService = {
  // obtiene los ajustes del usuario
  async getSettings(userId: string): Promise<SettingsResponseDto> {
    const snap = await settingsCol.doc(userId).get();
    return withDefaults(snap.data() as Partial<Settings> | undefined);
  },

  // actualiza los ajustes del usuario
  async updateSettings(userId: string, dto: UpdateSettingsDto): Promise<UpdateSettingsResponseDto> {
    const current = await settingsService.getSettings(userId);

    // modifica solo los campos recibidos y conserva los demas
    if (dto.theme !== undefined) current.theme = dto.theme;
    if (dto.notifications) Object.assign(current.notifications, dto.notifications);
    if (dto.reminders) Object.assign(current.reminders, dto.reminders);
    if (dto.privacy) Object.assign(current.privacy, dto.privacy);

    await settingsCol.doc(userId).set(current);

    return {
      message: "Ajustes guardados",
      settings: current,
    };
  },
};
