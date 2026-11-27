// define los dto para consultar, listar y actualizar el estado de las notificaciones

import {
  NotificationCategory,
  NotificationKind,
  NotificationSource,
} from "./notification.model";

// define los parametros permitidos para consultar la lista de notificaciones
export interface ListNotificationsQueryDto {
  category?: NotificationCategory;
  read?: boolean;
  page: number;
  limit: number;
}

// define la estructura de una notificacion y los datos que puede contener
export interface NotificationDto {
  id: string;
  title: string;
  body: string;
  category: NotificationCategory;
  source: NotificationSource;
  kind: NotificationKind;
  taskId: string | null;
  payload: Record<string, unknown> | null;
  sourcePublishedAt: string | null;
  isRead: boolean;
  readAt: string | null;
  createdAt: string;
}

// define la estructura de la respuesta al consultar las notificaciones
export interface ListNotificationsResponseDto {
  data: NotificationDto[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    unreadCount: number;
  };
}

// define la respuesta que se obtiene al marcar notificaciones como leidas
export interface MarkReadResponseDto {
  message: string;
  updated: number;
}