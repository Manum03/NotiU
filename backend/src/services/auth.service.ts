
// modulo de autenticacion y gestion de usuarios para crear consultar actualizar y listar perfiles almacenados en firestore asi como asignar roles segun la configuracion de administradores

import type { DecodedIdToken } from "firebase-admin/auth";
import { config } from "../config/env";
import { db } from "../config/firebase";
import { PublicUser, User, UserRole, toPublicUser } from "../models/user.model";
import { HttpError } from "../utils/http-error";
import { toDateOrNow } from "../utils/firestore";

// referencia a la coleccion de usuarios almacenada en firestore
const usersCol = db.collection("users");

// funcion para convertir un documento de firestore en un objeto de usuario con sus propiedades correspondientes
const fromDoc = (id: string, data: FirebaseFirestore.DocumentData): User => ({
  id,
  name: String(data.name ?? ""),
  email: String(data.email ?? ""),
  photoUrl: (data.photoUrl as string | null) ?? null,
  role: (data.role as UserRole) ?? "student",
  createdAt: toDateOrNow(data.createdAt),
});

// funcion para determinar el rol de un usuario segun su correo y conservar su rol actual cuando corresponda
const roleFor = (email: string, current?: UserRole): UserRole =>
  config.adminEmails.includes(email.toLowerCase()) ? "admin" : (current ?? "student");

// servicio de autenticacion para administrar los perfiles y la informacion de los usuarios en firestore
export const authService = {
  // funcion para verificar la existencia del usuario y crearlo o actualizar su rol cuando sea necesario
  async ensureUser(token: DecodedIdToken): Promise<User> {
    const ref = usersCol.doc(token.uid);
    const snap = await ref.get();
    const email = token.email ?? "";

    // validacion de usuarios existentes y actualizacion de su rol segun la configuracion de administradores
    if (snap.exists) {
      const user = fromDoc(snap.id, snap.data() ?? {});
      const role = roleFor(email, user.role);

      if (role !== user.role) {
        user.role = role;
        await ref.set({ role }, { merge: true });
      }

      return user;
    }

    // creacion del perfil de usuario cuando inicia sesion por primera vez
    const user: User = {
      id: token.uid,
      name: (token.name as string | undefined) || email.split("@")[0] || "Estudiante",
      email,
      photoUrl: (token.picture as string | undefined) ?? null,
      role: roleFor(email),
      createdAt: new Date(),
    };

    const { id: _id, ...data } = user;
    await ref.set(data);

    return user;
  },

  // funcion para obtener el perfil publico de un usuario mediante su identificador
  async getProfile(userId: string): Promise<PublicUser> {
    const snap = await usersCol.doc(userId).get();

    if (!snap.exists) {
      throw new HttpError(404, "Usuario no encontrado");
    }

    return toPublicUser(fromDoc(snap.id, snap.data() ?? {}));
  },

  // funcion para consultar varios usuarios mediante sus identificadores y devolverlos organizados en un mapa
  async getUsersByIds(ids: string[]): Promise<Map<string, PublicUser>> {
    const unique = [...new Set(ids)];
    const snaps = await Promise.all(unique.map((id) => usersCol.doc(id).get()));
    const users = new Map<string, PublicUser>();

    // recorrido de los documentos para agregar al mapa unicamente los usuarios existentes
    for (const snap of snaps) {
      if (snap.exists) {
        users.set(snap.id, toPublicUser(fromDoc(snap.id, snap.data() ?? {})));
      }
    }

    return users;
  },

  // funcion para actualizar el nombre visible de un usuario y verificar que su perfil exista
  async updateName(userId: string, name: string): Promise<void> {
    const ref = usersCol.doc(userId);

    if (!(await ref.get()).exists) {
      throw new HttpError(404, "Usuario no encontrado");
    }

    await ref.set({ name }, { merge: true });
  },

  // funcion para obtener el listado completo de usuarios y convertir sus documentos en perfiles publicos
  async listUsers(): Promise<PublicUser[]> {
    const snap = await usersCol.get();

    return snap.docs.map((doc) => toPublicUser(fromDoc(doc.id, doc.data() ?? {})));
  },
};
