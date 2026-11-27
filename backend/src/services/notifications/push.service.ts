
// modulo de notificaciones push para enviar mensajes a los dispositivos de los usuarios mediante expo gestionar las respuestas del servicio y eliminar tokens de dispositivos no registrados

import { Expo, ExpoPushMessage } from "expo-server-sdk";
import { config } from "../../config/env";
import { deviceService } from "../device.service";

// inicializacion del cliente de expo para gestionar el envio de notificaciones push
const expo = new Expo(config.expo.accessToken ? { accessToken: config.expo.accessToken } : {});

// estructura de los datos de una notificacion push y propiedades necesarias para definir su contenido
export interface PushPayload {
  title: string;
  body: string;
  data?: Record<string, unknown>;
}

// servicio de notificaciones push para enviar mensajes a los dispositivos registrados de los usuarios
export const pushService = {
  // funcion para enviar una notificacion a todos los dispositivos de un usuario y devolver la cantidad de envios aceptados
  async sendToUser(userId: string, payload: PushPayload): Promise<number> {
    const tokens = await deviceService.listTokens(userId);

    if (tokens.length === 0) return 0;

    // construccion de los mensajes con el contenido y las opciones de configuracion de expo
    const messages: ExpoPushMessage[] = tokens.map((to) => ({
      to,
      title: payload.title,
      body: payload.body,
      data: payload.data,
      sound: "default",
      priority: "high",
      channelId: "default",
    }));

    let accepted = 0;

    // division de los mensajes en lotes para enviarlos mediante el servicio de expo
    for (const batch of expo.chunkPushNotifications(messages)) {
      try {
        const tickets = await expo.sendPushNotificationsAsync(batch);

        // recorrido de las respuestas para identificar los envios aceptados y los errores de cada dispositivo
        for (let i = 0; i < tickets.length; i++) {
          const ticket = tickets[i];

          if (ticket.status === "ok") {
            accepted++;
          } else if (ticket.details?.error === "DeviceNotRegistered") {
            // eliminacion de tokens correspondientes a dispositivos que ya no estan registrados
            await deviceService.removeToken(String(batch[i].to));
          } else {
            // registro de errores devueltos por expo durante el envio de una notificacion
            console.warn("[push] Ticket con error:", ticket.message, ticket.details?.error);
          }
        }
      } catch (err) {
        // registro de errores cuando no es posible enviar un lote de notificaciones a expo
        console.error("[push] No se pudo enviar el lote a Expo", err);
      }
    }

    return accepted;
  },
};
