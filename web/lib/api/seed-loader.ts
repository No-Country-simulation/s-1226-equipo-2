import fs from "node:fs";
import path from "node:path";

export type SeedData = {
  _meta: Record<string, unknown>;
  usuarios: Array<Record<string, unknown>>;
  clientes: Array<Record<string, unknown>>;
  sedes: Array<Record<string, unknown>>;
  equipos: Array<Record<string, unknown>>;
  tipos_servicio: Array<Record<string, unknown>>;
  checklist_plantillas: Array<Record<string, unknown>>;
  ordenes_trabajo: Array<Record<string, unknown>>;
  asignaciones: Array<Record<string, unknown>>;
  historial: Array<Record<string, unknown>>;
  ejecuciones: Array<Record<string, unknown>>;
};

let cachedSeed: SeedData | null = null;

export function loadSeedData(): SeedData {
  if (cachedSeed) {
    return structuredClone(cachedSeed);
  }

  const seedPath = path.join(process.cwd(), "..", "contract", "seed.json");
  const raw = fs.readFileSync(seedPath, "utf-8");
  cachedSeed = JSON.parse(raw) as SeedData;

  return structuredClone(cachedSeed);
}