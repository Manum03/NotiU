
import { db } from "../config/firebase";
import {
  ListNotificationsQueryDto,
  ListNotificationsResponseDto,
  MarkReadResponseDto,
  NotificationDto,
} from "../models/notification.dto";
import { Notification } from "../models/notification.model";
import { HttpError } from "../utils/http-error";
import { chunk, iso, toDate, toDateOrNow } from "../utils/firestore";
import { pushService } from "./notifications/push.service";
import { settingsService } from "./settings.service";

// servicio de notificaciones, permite crear, consultar y marcar notificaciones como leidas, tambien permite enviar notificaciones push a los dispositivos del usuario

// coleccion de notificaciones de cada usuario en firestore
const col = (userId: string) =>
  db.collection("users").doc(userId).collection("notifications");

// cantidad maxima de notificaciones que se consultan
const MAX_SCAN = 300;

// datos necesarios para crear una notificacion
export type NewNotification = Pick<
  Notification,
  "title" | "body" | "category" | "source" | "kind"
> &
  Partial<
    Pick<
      Notification,
      "taskId" | "externalId" | "payload" | "sourcePublishedAt"
    >
  >;

// convierte un documento de firestore en una notificacion
const fromDoc = (
  userId: string,
  id: string,
  d: FirebaseFirestore.DocumentData
): Notification => ({
  id,
  userId,
  title: String(d.title ?? ""),
  body: String(d.body ?? ""),
  category: d.category ?? "INFORMATIVE",
  source: d.source ?? "SYSTEM",
  kind: d.kind ?? "SYSTEM",
  taskId: d.taskId ?? null,
  externalId: d.externalId ?? null,
  payload: d.payload ?? null,
  sourcePublishedAt: toDate(d.sourcePublishedAt),
  readAt: toDate(d.readAt),
  createdAt: toDateOrNow(d.createdAt),
});

// convierte una notificacion al formato de respuesta
const toDto = (n: Notification): NotificationDto => ({
  id: n.id,
  title: n.title,
  body: n.body,
  category: n.category,
  source: n.source,
  kind: n.kind,
  taskId: n.taskId,
  payload: n.payload,
  sourcePublishedAt: iso(n.sourcePublishedAt),
  isRead: n.readAt !== null,
  readAt: iso(n.readAt),
  createdAt: n.createdAt.toISOString(),
});

export const notificationService = {
  // crea y guarda una notificacion en firestore
  async create(userId: string, data: NewNotification): Promise<Notification> {
    const ref = col(userId).doc();

    const notification: Notification = {
      id: ref.id,
      userId,
      taskId: null,
      externalId: null,
      payload: null,
      sourcePublishedAt: null,
      readAt: null,
      createdAt: new Date(),
      ...data,
    };

    const { id: _id, ...stored } = notification;
    await ref.set(stored);

    return notification;
  },

  // guarda la notificacion y envia una alerta push si esta activada
  async notifyUser(userId: string, data: NewNotification): Promise<Notification> {
    const notification = await notificationService.create(userId, data);
    const settings = await settingsService.getSettings(userId);

    if (settings.notifications.push) {
      await pushService.sendToUser(userId, {
        title: notification.title,
        body: notification.body,
        data: {
          notificationId: notification.id,
          taskId: notification.taskId,
          kind: notification.kind,
        },
      });
    }

    return notification;
  },

  // consulta las notificaciones y permite filtrarlas por categoria y lectura
  async list(
    userId: string,
    query: ListNotificationsQueryDto
  ): Promise<ListNotificationsResponseDto> {
    const [snap, unread] = await Promise.all([
      col(userId).orderBy("createdAt", "desc").limit(MAX_SCAN).get(),
      col(userId).where("readAt", "==", null).count().get(),
    ]);

    const filtered = snap.docs
      .map((d) => fromDoc(userId, d.id, d.data()))
      .filter(
        (n) => query.category === undefined || n.category === query.category
      )
      .filter(
        (n) => query.read === undefined || (n.readAt !== null) === query.read
      );

    const total = filtered.length;
    const start = (query.page - 1) * query.limit;

    return {
      data: filtered.slice(start, start + query.limit).map(toDto),
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit),
        unreadCount: unread.data().count,
      },
    };
  },

  // marca una notificacion como leida
  async markRead(
    userId: string,
    notificationId: string
  ): Promise<NotificationDto> {
    const ref = col(userId).doc(notificationId);
    const snap = await ref.get();

    if (!snap.exists) {
      throw new HttpError(404, "Notificación no encontrada");
    }

    const n = fromDoc(userId, snap.id, snap.data() ?? {});

    if (!n.readAt) {
      n.readAt = new Date();
      await ref.update({ readAt: n.readAt });
    }

    return toDto(n);
  },

  // marca todas las notificaciones pendientes como leidas
  async markAllRead(userId: string): Promise<MarkReadResponseDto> {
    const snap = await col(userId).where("readAt", "==", null).get();
    const now = new Date();

    for (const group of chunk(snap.docs, 400)) {
      const batch = db.batch();

      group.forEach((d) => batch.update(d.ref, { readAt: now }));

      await batch.commit();
    }

    return {
      message: "Notificaciones marcadas como leídas",
      updated: snap.size,
    };
  },
};
