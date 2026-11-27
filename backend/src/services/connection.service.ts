
// modulo de conexiones entre usuarios para gestionar solicitudes de contacto consultar compañeros crear conexiones aceptar o rechazar solicitudes y administrar las relaciones entre estudiantes mediante firestore

import { randomUUID } from "node:crypto";
import { db } from "../config/firebase";
import {
  ConnectionPeerDto,
  CreateConnectionRequestDto,
  CreateConnectionRequestResponseDto,
  DeleteConnectionResponseDto,
  ListConnectionsFilters,
  ListConnectionsResponseDto,
  ListPeersFilters,
  ListPeersResponseDto,
  PeerConnectionStatus,
  PeerDto,
  RespondConnectionRequestDto,
  RespondConnectionRequestResponseDto,
} from "../models/connection.dto";
import { Connection } from "../models/connection.model";
import { HttpError } from "../utils/http-error";
import { toDate, toDateOrNow } from "../utils/firestore";
import { fold, normalize } from "../utils/text";
import { authService } from "./auth.service";
import { profileService } from "./profile.service";
import { settingsService } from "./settings.service";
import { subjectService } from "./subject.service";

// referencia a la coleccion de conexiones almacenada en firestore
const connectionsCol = db.collection("connections");

// funcion para convertir un documento de firestore en un objeto de conexion con sus propiedades correspondientes
const fromDoc = (id: string, d: FirebaseFirestore.DocumentData): Connection => ({
  id,
  requesterId: String(d.requesterId ?? ""),
  targetId: String(d.targetId ?? ""),
  message: String(d.message ?? ""),
  status: d.status ?? "pending",
  createdAt: toDateOrNow(d.createdAt),
  respondedAt: toDate(d.respondedAt),
});

// funcion para convertir una conexion en un documento de firestore y agregar los identificadores de sus participantes
const toDoc = ({ id: _id, ...rest }: Connection) => ({
  ...rest,
  participants: [rest.requesterId, rest.targetId],
});

// funcion para consultar todas las conexiones y solicitudes en las que participa un usuario mediante su identificador
const connectionsOf = async (userId: string): Promise<Connection[]> => {
  const snap = await connectionsCol.where("participants", "array-contains", userId).get();

  return snap.docs.map((doc) => fromDoc(doc.id, doc.data()));
};

// funcion para verificar si un usuario participa en una conexion como solicitante o destinatario
const involves = (c: Connection, userId: string): boolean =>
  c.requesterId === userId || c.targetId === userId;

// funcion para obtener el identificador del otro participante de una conexion
const otherUserId = (c: Connection, userId: string): string =>
  c.requesterId === userId ? c.targetId : c.requesterId;

// funcion para buscar una solicitud pendiente o conexion aceptada entre dos usuarios en cualquier direccion
const findActiveBetween = async (a: string, b: string): Promise<Connection | undefined> =>
  activeWith(await connectionsOf(a), a, b);

// funcion para buscar una conexion activa entre dos usuarios dentro de una lista de conexiones previamente consultada
const activeWith = (mine: Connection[], a: string, b: string): Connection | undefined =>
  mine.find((c) => c.status !== "rejected" && involves(c, a) && involves(c, b));

// funcion para convertir el estado de una conexion en el estado utilizado para mostrar la relacion entre compañeros
const toPeerStatus = (c: Connection | undefined): PeerConnectionStatus => {
  if (!c) return "none";

  return c.status === "accepted" ? "connected" : "pending";
};

// funcion para obtener los nombres y datos academicos de otros participantes mediante sus identificadores
const loadPeers = async (userIds: string[]): Promise<Map<string, ConnectionPeerDto>> => {
  const [users, infos] = await Promise.all([
    authService.getUsersByIds(userIds),
    profileService.getAcademicInfoMany(userIds),
  ]);

  const peers = new Map<string, ConnectionPeerDto>();

  // recorrido de los participantes para construir un mapa con su informacion personal y academica
  for (const id of userIds) {
    const info = infos.get(id);

    peers.set(id, {
      id: String(id),
      name: users.get(id)?.name ?? "Usuario",
      career: info?.career ?? "",
      avatarUrl: info?.avatarUrl,
    });
  }

  return peers;
};

// funcion para buscar una conexion mediante su identificador y generar un error cuando no existe
const findConnection = async (id: string, notFoundMessage: string): Promise<Connection> => {
  const snap = await connectionsCol.doc(id).get();

  if (!snap.exists) {
    throw new HttpError(404, notFoundMessage);
  }

  return fromDoc(snap.id, snap.data() ?? {});
};

// servicio de conexiones para administrar las relaciones solicitudes y consultas de compañeros entre usuarios de la plataforma
export const connectionService = {
  // funcion para contar las conexiones aceptadas de un usuario y utilizar el resultado en las estadisticas de su perfil
  async countConnections(userId: string): Promise<number> {
    return (await connectionsOf(userId)).filter((c) => c.status === "accepted").length;
  },

  // funcion para listar compañeros disponibles aplicando filtros de carrera materias y nombre con informacion academica y estado de conexion
  async listPeers(userId: string, filters: ListPeersFilters): Promise<ListPeersResponseDto> {
    const career = filters.career ? fold(filters.career) : undefined;
    const code = filters.subjectCode ? normalize(filters.subjectCode) : undefined;
    const term = filters.search ? fold(filters.search) : undefined;

    // consulta de las materias del usuario los demas usuarios registrados y sus conexiones actuales
    const [mySubjects, users, mine] = await Promise.all([
      subjectService.getOwnedSubjects(userId),
      authService.listUsers(),
      connectionsOf(userId),
    ]);

    // conjunto de codigos de las materias del usuario para identificar asignaturas compartidas
    const myCodes = new Set(mySubjects.map((s) => normalize(s.code)));

    // exclusion del usuario autenticado para evitar que aparezca en su propio listado de compañeros
    const others = users.filter((u) => u.id !== userId);

    // consulta paralela de las configuraciones perfiles academicos y materias de los demas usuarios
    const [settings, infos, subjectsByUser] = await Promise.all([
      Promise.all(others.map((u) => settingsService.getSettings(u.id))),
      profileService.getAcademicInfoMany(others.map((u) => u.id)),
      Promise.all(others.map((u) => subjectService.getOwnedSubjects(u.id))),
    ]);

    const filtered: PeerDto[] = [];

    // recorrido de los usuarios para aplicar filtros de privacidad y criterios de busqueda
    for (const [i, user] of others.entries()) {
      // exclusion de estudiantes que tienen desactivada la opcion de mostrar su perfil a otros compañeros
      if (!settings[i].privacy.showProfileToPeers) continue;

      const info = infos.get(user.id) ?? { career: "", semester: 1 };
      const peerSubjects = subjectsByUser[i];

      // validacion del filtro de carrera academica
      if (career !== undefined && !fold(info.career).includes(career)) continue;

      // validacion del filtro de codigo de asignatura
      if (code !== undefined && !peerSubjects.some((s) => normalize(s.code) === code)) continue;

      // validacion del filtro de nombre del usuario
      if (term !== undefined && !fold(user.name).includes(term)) continue;

      // construccion del registro del compañero con sus datos academicos materias compartidas y estado de conexion
      filtered.push({
        id: String(user.id),
        name: user.name,
        career: info.career,
        semester: info.semester,
        sharedSubjects: peerSubjects.filter((s) => myCodes.has(normalize(s.code))).map((s) => s.name),
        connectionStatus: toPeerStatus(activeWith(mine, userId, user.id)),
      });
    }

    // ordenamiento de los compañeros segun la cantidad de materias compartidas y despues por nombre
    filtered.sort(
      (a, b) =>
        b.sharedSubjects.length - a.sharedSubjects.length || a.name.localeCompare(b.name, "es"),
    );

    const total = filtered.length;
    const start = (filters.page - 1) * filters.limit;

    // construccion de la respuesta con los compañeros encontrados y los metadatos de paginacion
    return {
      data: filtered.slice(start, start + filters.limit),
      meta: {
        page: filters.page,
        limit: filters.limit,
        total,
        totalPages: Math.ceil(total / filters.limit),
      },
    };
  },

  // funcion para listar las conexiones aceptadas y solicitudes pendientes recibidas o enviadas por el usuario
  async listConnections(userId: string, filters: ListConnectionsFilters): Promise<ListConnectionsResponseDto> {
    // consulta de las conexiones del usuario excluyendo las solicitudes rechazadas
    const mine = (await connectionsOf(userId)).filter((c) => c.status !== "rejected");

    // obtencion de los datos personales y academicos de los otros participantes
    const peers = await loadPeers(mine.map((c) => otherUserId(c, userId)));

    const peerOf = (c: Connection): ConnectionPeerDto => peers.get(otherUserId(c, userId))!;

    // construccion del listado de conexiones aceptadas segun el filtro de estado seleccionado
    const accepted =
      filters.status === "pending"
        ? []
        : mine
            .filter((c) => c.status === "accepted")
            .map((c) => ({
              connectionId: c.id,
              peer: peerOf(c),
              since: (c.respondedAt ?? c.createdAt).toISOString(),
            }));

    // construccion del listado de solicitudes pendientes segun su direccion y fecha de creacion
    const pending =
      filters.status === "accepted"
        ? []
        : mine
            .filter((c) => c.status === "pending")
            .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
            .map((c) => ({
              requestId: c.id,
              direction: c.requesterId === userId ? ("sent" as const) : ("received" as const),
              peer: peerOf(c),
              message: c.message,
              createdAt: c.createdAt.toISOString(),
            }));

    return { connections: accepted, pendingRequests: pending };
  },

  // funcion para crear una solicitud de conexion entre dos usuarios y validar que no exista una relacion previa
  async createRequest(
    userId: string,
    dto: CreateConnectionRequestDto,
  ): Promise<CreateConnectionRequestResponseDto> {
    // validacion para impedir que un usuario se envie una solicitud a si mismo
    if (dto.targetUserId === userId) {
      throw new HttpError(400, "No puedes enviarte una solicitud a ti mismo");
    }

    // verificacion de la existencia del usuario destinatario
    await authService.getProfile(dto.targetUserId);

    // busqueda de solicitudes pendientes o conexiones aceptadas entre ambos usuarios
    const existing = await findActiveBetween(userId, dto.targetUserId);

    // validacion para impedir solicitudes duplicadas cuando ya existe una conexion aceptada
    if (existing?.status === "accepted") {
      throw new HttpError(409, "Ya estás conectado con este usuario");
    }

    // validacion para impedir el envio de solicitudes duplicadas
    if (existing) {
      throw new HttpError(409, "Ya existe una solicitud pendiente con este usuario");
    }

    // construccion de la nueva solicitud con el usuario autenticado como remitente
    const request: Connection = {
      id: randomUUID(),
      requesterId: userId,
      targetId: dto.targetUserId,
      message: dto.message ?? "",
      status: "pending",
      createdAt: new Date(),
      respondedAt: null,
    };

    // almacenamiento de la solicitud en firestore
    await connectionsCol.doc(request.id).set(toDoc(request));

    // construccion de la respuesta con los datos de la solicitud creada
    return {
      message: "Solicitud enviada",
      request: {
        id: request.id,
        targetUserId: String(request.targetId),
        status: "pending",
        createdAt: request.createdAt.toISOString(),
      },
    };
  },

  // funcion para aceptar o rechazar una solicitud de conexion y actualizar su estado en firestore
  async respondRequest(
    userId: string,
    requestId: string,
    dto: RespondConnectionRequestDto,
  ): Promise<RespondConnectionRequestResponseDto> {
    // busqueda de la solicitud mediante su identificador
    const request = await findConnection(requestId, "Solicitud no encontrada");

    // validacion para permitir que unicamente el destinatario responda la solicitud
    if (request.targetId !== userId) {
      throw new HttpError(403, "No eres el destinatario de esta solicitud");
    }

    // validacion para impedir que una solicitud ya respondida vuelva a modificarse
    if (request.status !== "pending") {
      throw new HttpError(409, "La solicitud ya fue respondida");
    }

    // actualizacion del estado de la solicitud segun la accion seleccionada por el destinatario
    request.status = dto.action === "accept" ? "accepted" : "rejected";
    request.respondedAt = new Date();

    // almacenamiento del nuevo estado y la fecha de respuesta en firestore
    await connectionsCol.doc(request.id).update({
      status: request.status,
      respondedAt: request.respondedAt,
    });

    // construccion de la respuesta segun la solicitud haya sido aceptada o rechazada
    return request.status === "accepted"
      ? { message: "Solicitud actualizada", status: "accepted", connectionId: request.id }
      : { message: "Solicitud actualizada", status: "rejected" };
  },

  // funcion para eliminar una conexion aceptada o cancelar una solicitud pendiente segun los permisos del usuario
  async deleteConnection(userId: string, connectionId: string): Promise<DeleteConnectionResponseDto> {
    // busqueda de la conexion mediante su identificador
    const connection = await findConnection(connectionId, "Conexión no encontrada");

    // validacion para impedir la eliminacion de conexiones que ya fueron rechazadas
    if (connection.status === "rejected") {
      throw new HttpError(404, "Conexión no encontrada");
    }

    // verificacion de permisos segun el estado de la conexion y la participacion del usuario
    const allowed =
      connection.status === "accepted" ? involves(connection, userId) : connection.requesterId === userId;

    if (!allowed) {
      throw new HttpError(403, "No tienes permisos sobre esta conexión");
    }

    // eliminacion de la conexion o solicitud de firestore
    await connectionsCol.doc(connection.id).delete();

    return {
      message: "Conexión eliminada correctamente",
      deletedId: connection.id,
    };
  },
};
