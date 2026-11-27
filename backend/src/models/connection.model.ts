// connection.model.ts - modelo de conexiones
// define los estados, las acciones y la estructura de una solicitud de conexion entre companeros

// estados posibles de una solicitud
export const CONNECTION_STATUSES = ["pending", "accepted", "rejected"] as const;
export type ConnectionStatus = (typeof CONNECTION_STATUSES)[number];

// acciones con las que el destinatario responde una solicitud
export const CONNECTION_ACTIONS = ["accept", "reject"] as const;
export type ConnectionAction = (typeof CONNECTION_ACTIONS)[number];

// una solicitud aceptada es la conexion: el id de la solicitud y el de la conexion coinciden
export interface Connection {
  id: string;
  requesterId: string; // quien envia la solicitud
  targetId: string; // quien la recibe (el unico que puede aceptarla o rechazarla)
  message: string;
  status: ConnectionStatus;
  createdAt: Date;
  respondedAt: Date | null; // null mientras no se ha respondido
}
