
// modulo de gestion de dispositivos para registrar consultar y eliminar tokens de notificaciones push asociados a los usuarios mediante firestore y validar la informacion de cada dispositivo

import { Expo } from "expo-server-sdk";
import { db } from "../config/firebase";
import { HttpError } from "../utils/http-error";
import { shortHash } from "../utils/crypto";

// tipo de plataforma desde la cual se registran los dispositivos que reciben notificaciones push
export type DevicePlatform = "android" | "ios" | "web";

// referencia a la coleccion de dispositivos almacenada en firestore
const devicesCol = db.collection("devices");

// servicio de dispositivos para administrar los tokens utilizados en el envio de notificaciones push
export const deviceService = {
  // funcion para registrar un dispositivo y asociar su token al usuario correspondiente
  async register(userId: string, token: string, platform: DevicePlatform): Promise<void> {
    // validacion del formato del token de expo antes de almacenarlo
    if (!Expo.isExpoPushToken(token)) {
      throw new HttpError(400, "Datos inválidos", [
        "token debe ser un Expo push token (ExponentPushToken[...])",
      ]);
    }

    // almacenamiento del token y la informacion del dispositivo en firestore mediante su hash
    await devicesCol.doc(shortHash(token)).set({
      userId,
      token,
      platform,
      updatedAt: new Date(),
    });
  },

  // funcion para eliminar el registro de un dispositivo cuando el usuario cierra sesion o deja de utilizarlo
  async unregister(userId: string, token: string): Promise<void> {
    const ref = devicesCol.doc(shortHash(token));
    const snap = await ref.get();

    // verificacion de que el token pertenezca al usuario antes de eliminarlo
    if (snap.exists && snap.get("userId") === userId) {
      await ref.delete();
    }
  },

  // funcion para consultar todos los tokens de notificaciones push asociados a un usuario
  async listTokens(userId: string): Promise<string[]> {
    const snap = await devicesCol.where("userId", "==", userId).get();

    // conversion de los documentos encontrados en una lista de tokens
    return snap.docs.map((d) => String(d.get("token")));
  },

  // funcion para eliminar un token cuando expo informa que el dispositivo ya no esta registrado
  async removeToken(token: string): Promise<void> {
    await devicesCol.doc(shortHash(token)).delete();
  },
};
