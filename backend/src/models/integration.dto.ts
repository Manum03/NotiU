// integration.dto.ts - dtos de integraciones
// define los tipos de entrada y salida de la api de integraciones (moodle y google classroom)
import { IntegrationProvider, IntegrationStatus, SyncStats } from "./integration.model";

// estado de una integracion tal como se le muestra al usuario
export interface IntegrationDto {
  provider: IntegrationProvider;
  label: string; // nombre visible del proveedor
  connected: boolean;
  status: IntegrationStatus | null;
  displayName: string | null;
  lastSyncAt: string | null; // ultimo intento de sincronizacion
  lastSuccessAt: string | null; // ultima sincronizacion exitosa
  lastError: string | null;
  lastStats: SyncStats | null;
}

export interface ListIntegrationsResponseDto {
  data: IntegrationDto[];
}

// body para conectar moodle con el enlace del calendario
export interface ConnectMoodleDto {
  icalUrl: string;
}

// body para conectar google classroom con el codigo que envia la app
export interface ConnectClassroomDto {
  serverAuthCode: string;
}

// resultado de una sincronizacion
export interface SyncResultDto extends SyncStats {
  provider: IntegrationProvider;
  durationMs: number; // duracion de la sincronizacion en milisegundos
}

// respuesta al conectar: la integracion y el resultado de la primera sincronizacion
export interface ConnectResponseDto {
  message: string;
  integration: IntegrationDto;
  sync: SyncResultDto;
}