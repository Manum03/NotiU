
import { db } from "../config/firebase";
import {
  ProfileResponseDto,
  UpdateProfileDto,
  UpdateProfileResponseDto,
} from "../models/profile.dto";
import { Profile } from "../models/profile.model";
import { authService } from "./auth.service";
import { connectionService } from "./connection.service";
import { subjectService } from "./subject.service";

// servicio de perfiles academicos, permite consultar y actualizar la informacion personal y academica del usuario, tambien obtiene estadisticas de materias y conexiones

// coleccion de perfiles en firestore
const profilesCol = db.collection("profiles");

// valores por defecto para un perfil nuevo
const defaults = (userId: string): Profile => ({
  userId,
  career: "",
  semester: 1,
  university: "",
  interests: [],
});

// convierte un documento de firestore en un perfil
const fromDoc = (
  userId: string,
  d: FirebaseFirestore.DocumentData | undefined
): Profile => {
  if (!d) return defaults(userId);

  return {
    userId,
    bio: d.bio ?? undefined,
    career: String(d.career ?? ""),
    semester: Number(d.semester ?? 1),
    university: String(d.university ?? ""),
    avatarUrl: d.avatarUrl ?? undefined,
    interests: Array.isArray(d.interests) ? d.interests : [],
  };
};

// convierte un perfil al formato de firestore
const toDoc = (p: Profile) => ({
  bio: p.bio ?? null,
  career: p.career,
  semester: p.semester,
  university: p.university,
  avatarUrl: p.avatarUrl ?? null,
  interests: p.interests,
});

// consulta el perfil del usuario
const loadProfile = async (userId: string): Promise<Profile> =>
  fromDoc(userId, (await profilesCol.doc(userId).get()).data());

// construye la respuesta del perfil con sus estadisticas
const buildProfileResponse = async (
  userId: string,
  profile?: Profile
): Promise<ProfileResponseDto> => {
  const [user, current, subjects, connections] = await Promise.all([
    authService.getProfile(userId),
    profile ?? loadProfile(userId),
    subjectService.countSubjects(userId),
    connectionService.countConnections(userId),
  ]);

  return {
    id: String(user.id),
    name: user.name,
    bio: current.bio,
    career: current.career,
    semester: current.semester,
    university: current.university,
    avatarUrl: current.avatarUrl,
    interests: [...current.interests],
    stats: { subjects, connections },
  };
};

export const profileService = {
  // consulta los datos academicos de varios usuarios
  async getAcademicInfoMany(
    userIds: string[]
  ): Promise<Map<string, Pick<Profile, "career" | "semester" | "avatarUrl">>> {
    const unique = [...new Set(userIds)];
    const profiles = await Promise.all(unique.map((id) => loadProfile(id)));

    return new Map(
      profiles.map((p) => [
        p.userId,
        {
          career: p.career,
          semester: p.semester,
          avatarUrl: p.avatarUrl,
        },
      ])
    );
  },

  // obtiene la informacion completa del perfil
  async getProfile(userId: string): Promise<ProfileResponseDto> {
    return buildProfileResponse(userId);
  },

  // actualiza los datos personales y academicos del perfil
  async updateProfile(
    userId: string,
    dto: UpdateProfileDto
  ): Promise<UpdateProfileResponseDto> {
    const profile = await loadProfile(userId);

    // actualiza el nombre si fue enviado
    if (dto.name !== undefined) {
      await authService.updateName(userId, dto.name);
    }

    // modifica solo los campos recibidos
    if (dto.bio !== undefined) profile.bio = dto.bio || undefined;
    if (dto.career !== undefined) profile.career = dto.career;
    if (dto.semester !== undefined) profile.semester = dto.semester;
    if (dto.avatarUrl !== undefined) profile.avatarUrl = dto.avatarUrl;
    if (dto.interests !== undefined) profile.interests = dto.interests;

    await profilesCol.doc(userId).set(toDoc(profile));

    return {
      message: "Perfil actualizado",
      profile: await buildProfileResponse(userId, profile),
    };
  },
};
