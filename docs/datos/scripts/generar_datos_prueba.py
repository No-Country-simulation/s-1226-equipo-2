#!/usr/bin/env python3
"""Datos de prueba SINTÉTICOS para FieldFlow (DATOS-08).

Parte de los catálogos de contract/seed.json, los amplía y simula ~12 semanas de
operación siguiendo la máquina de estados del contrato (openapi.yaml 0.2.1):
asignaciones sin solapamiento, viajes, ejecuciones, visitas fallidas,
reprogramaciones, conformidades, rechazos, cierres sin firma y cancelaciones.
El resultado tiene la misma forma que contract/seed.json, así que lo leen
kpis_seed.py y hechos_ot.py (y el mock, si el equipo lo quiere).

Salidas en docs/datos/datos-prueba/:
- seed-sintetico.json: forma del contrato 0.2.1, sin campos propuestos.
- seed-sintetico-propuestas.json: los mismos hechos más los campos propuestos en
  DATOS-04 (B-01 creado_en, B-02 estado_operativo, B-04 motivo_codigo,
  B-06 origen y ot_origen_id, B-11 momento de la foto). Los nombres son los de la
  matriz y se confirman en el PR al contrato.

Es reproducible: con la misma semilla genera exactamente los mismos archivos.
Los porcentajes salen de los PARÁMETROS de abajo, no de una operación real:
sirven para probar pantallas, controles e indicadores, no para sacar
conclusiones de negocio. Los usuarios no tienen contraseña: no sirven para
iniciar sesión en el mock.

Uso (desde la raíz del repo, Python 3.9 o superior, sin dependencias):
    python3 docs/datos/scripts/generar_datos_prueba.py
    python3 docs/datos/scripts/generar_datos_prueba.py --semilla 7 --salida /tmp/prueba
"""
from __future__ import annotations

import argparse
import copy
import heapq
import json
import math
import random
import sys
import uuid
from datetime import date, datetime, time, timedelta, timezone
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[3]
RUTA_SEED = RAIZ / "contract" / "seed.json"
SALIDA = RAIZ / "docs" / "datos" / "datos-prueba"

TZ = timezone(timedelta(hours=-5))  # America/Bogota (sin horario de verano)
NS = uuid.UUID("6f1e2d3c-5a4b-4c3d-8e2f-000000000000")  # ids estables con uuid5

# ---------------------------------------------------------------------------
# Parámetros de la simulación (supuestos de diseño, no datos reales)
# ---------------------------------------------------------------------------
PARAMS = {
    "semilla": 20261210,
    "semanas": 12,
    "ahora_local": "2026-12-10T17:30",       # último momento del conjunto, hora de Bogotá
    "frecuencia_preventiva_dias": {"critica": 28, "alta": 42, "media": 56, "baja": 84},
    "correctivas_por_semana": {"critica": 0.12, "alta": 0.08, "media": 0.05, "baja": 0.03},
    "prob_interna": 0.04,
    "prob_cancelar_pendiente": 0.03,
    "prob_cancelar_asignada": 0.02,
    "prob_mover_agenda": 0.05,
    "prob_reprogramar_antes_de_viajar": 0.07,
    "prob_sin_acceso": 0.04,
    "prob_colaborador": 0.10,
    "prob_hallazgo_en_preventiva": 0.15,
    "conformidad": {"conforme": 0.68, "conforme_con_observaciones": 0.20, "sin_firma": 0.08, "no_conforme": 0.04},
    "estado_equipo": {"operativo": 0.82, "con_observaciones": 0.14, "fuera_de_servicio": 0.04},
    "prob_variante_si": 0.03,                # "Sí"/"SI" en vez de "si" (defecto sembrado)
    "prob_medicion_no_numerica": 0.03,       # "220 V" o "N/A" en `valor` (defecto sembrado)
    "prob_vinculo_en_texto": 0.6,            # la OT de seguimiento menciona la original en el texto
}

# Perfil de cada técnico: probabilidad de empezar después de la ventana, de subir foto
# cuando el tipo la requiere, de que la visita falle, de que la falla reincida y de
# escribir una nota genérica. Son parámetros para que los indicadores muestren
# diferencias; no describen a ninguna persona real.
TECNICOS = [
    # id del seed o None, nombre, tarde, foto, visita_fallida, reincidencia, nota_generica
    ("00000000-0000-0000-0000-000000000502", "Carlos Méndez", 0.08, 0.85, 0.08, 0.08, 0.05),
    ("00000000-0000-0000-0000-000000000503", "Andrea Ríos", 0.05, 0.95, 0.06, 0.05, 0.03),
    (None, "Luis Herrera", 0.22, 0.60, 0.15, 0.18, 0.20),
    (None, "Marcela Gómez", 0.06, 0.92, 0.05, 0.06, 0.05),
    (None, "Julián Castro", 0.12, 0.75, 0.12, 0.12, 0.10),
    (None, "Paola Duarte", 0.04, 0.97, 0.07, 0.07, 0.04),
]
ADMIN_ID = "00000000-0000-0000-0000-000000000501"

CLIENTES_NUEVOS = [
    ("Edificio Mirador", "Sandra Vélez", ["Torre A", "Torre B"]),
    ("Lácteos La Pradera", "Hernán Ortiz", ["Planta Cota", "Bodega Fontibón"]),
    ("Centro Logístico Occidente", "Mónica Rey", ["Muelle 1"]),
    ("Residencial Los Cerezos", "Álvaro Pinto", ["Conjunto Etapa 1", "Conjunto Etapa 2"]),
]
CIUDADES = ["Bogotá", "Bogotá", "Bogotá", "Chía", "Cota", "Mosquera"]

# Tipos de equipo con fallas típicas (síntoma, componente, acción) y su medición.
TIPOS_EQUIPO = {
    "ascensor": {
        "nombres": ["Ascensor principal", "Ascensor de servicio", "Montacargas"],
        "marcas": [("Otis", "Gen2"), ("Schindler", "3300"), ("Mitsubishi", "NexWay")],
        "fallas": [("se detiene entre pisos", "contactor del motor", "cambio"),
                   ("la puerta no cierra", "operador de puerta", "ajuste"),
                   ("ruido en la cabina", "guías", "lubricación"),
                   ("nivelación incorrecta", "tarjeta de control", "reprogramación")],
        "medicion": ("Holgura de puerta", "mm", 2.0, 0.6),
    },
    "bomba": {
        "nombres": ["Bomba hidráulica", "Bomba contra incendio", "Bomba de agua potable"],
        "marcas": [("Grundfos", "CR 15-5"), ("Pedrollo", "F 50"), ("Ebara", "3M 40")],
        "fallas": [("pierde presión", "sello mecánico", "cambio"),
                   ("fuga en la carcasa", "empaque", "cambio"),
                   ("vibración excesiva", "rodamiento", "cambio"),
                   ("no arranca", "presostato", "ajuste")],
        "medicion": ("Presión de descarga", "bar", 6.0, 0.8),
    },
    "caldera": {
        "nombres": ["Caldera", "Caldera auxiliar"],
        "marcas": [("Bosch", "TR-500"), ("Viessmann", "Vitoplex 100")],
        "fallas": [("no enciende", "electrodo de ignición", "cambio"),
                   ("baja presión de vapor", "bomba de alimentación", "ajuste"),
                   ("alarma de llama", "sensor de llama", "limpieza"),
                   ("fuga de agua", "válvula de seguridad", "cambio")],
        "medicion": ("Presión de vapor", "psi", 90.0, 8.0),
    },
    "planta": {
        "nombres": ["Planta eléctrica", "Planta de respaldo"],
        "marcas": [("Caterpillar", "DE-150"), ("Cummins", "C175 D5")],
        "fallas": [("no arranca", "batería", "cambio"),
                   ("baja tensión de salida", "regulador de voltaje", "ajuste"),
                   ("humo negro", "filtro de combustible", "cambio"),
                   ("alarma de temperatura", "radiador", "limpieza")],
        "medicion": ("Voltaje de salida", "V", 220.0, 4.0),
    },
    "chiller": {
        "nombres": ["Chiller", "Unidad de aire acondicionado"],
        "marcas": [("Carrier", "30RB"), ("Trane", "CGAM")],
        "fallas": [("no enfría", "válvula de expansión", "ajuste"),
                   ("alta presión de condensación", "condensador", "limpieza"),
                   ("ruido en el compresor", "compresor", "revisión")],
        "medicion": ("Temperatura de agua helada", "°C", 7.0, 0.8),
    },
    "ups": {
        "nombres": ["UPS de datos", "UPS de quirófanos"],
        "marcas": [("APC", "Symmetra PX"), ("Eaton", "93PM")],
        "fallas": [("alarma de batería", "banco de baterías", "cambio"),
                   ("se apaga con carga", "inversor", "revisión"),
                   ("no transfiere a red", "tarjeta de control", "reprogramación")],
        "medicion": ("Autonomía", "min", 25.0, 4.0),
    },
}
TIPO_POR_NOMBRE_SEED = {"Ascensor principal": "ascensor", "Bomba hidráulica": "bomba",
                        "Caldera": "caldera", "Planta eléctrica": "planta"}

MOTIVOS = {
    "cliente_no_disponible": ["Cliente no disponible", "cliente no estaba", "No hay quien reciba",
                              "Cliente pide cambiar la fecha"],
    "cambio_prioridad": ["Cambio de prioridad", "Se atiende una urgencia en otra sede",
                         "prioridad cambiada por el admin"],
    "sin_acceso": ["No se pudo acceder", "Sin acceso al cuarto técnico", "No dejaron ingresar",
                   "Portería sin autorización"],
    "falta_repuesto": ["Falta repuesto", "falta el repuesto", "No hay repuesto en bodega",
                       "esperando pieza del proveedor"],
    "requiere_otro_tecnico": ["Requiere técnico especialista", "se necesita otro técnico",
                              "Requiere apoyo de un especialista"],
    "clima_o_seguridad": ["Lluvia fuerte, trabajo en altura suspendido", "Condiciones inseguras en el sitio"],
    "cliente_desiste": ["Cliente desiste", "El cliente canceló el servicio"],
    "duplicada": ["OT duplicada", "Duplicada de otra OT"],
    "no_conforme": ["Cliente no conforme: la falla persiste", "No conforme, trabajo incompleto"],
    "sin_firma": ["Cierre sin firma: responsable ausente", "Cierre sin firma: no había persona autorizada"],
}
COMENTARIO_SIN_FIRMA = ["Responsable no estaba en sitio", "No había persona autorizada para firmar",
                        "El cliente prefirió no firmar"]
COMENTARIO_NO_CONFORME = ["El equipo sigue presentando la falla", "El cliente considera el trabajo incompleto"]
COMENTARIO_OBSERVACIONES = ["Se recomienda revisión en 3 meses", "Programar cambio de pieza en la próxima visita",
                            "Equipo operativo, con desgaste visible"]
NOTAS_GENERICAS = ["ok", "todo ok", "sin novedad", "listo", "trabajo realizado"]
QUIEN_REPORTA = ["recepción", "el administrador del edificio", "el jefe de mantenimiento", "seguridad",
                 "el cliente por teléfono"]


# ---------------------------------------------------------------------------
# Utilidades de tiempo e identificadores
# ---------------------------------------------------------------------------
def uid(etiqueta: str) -> str:
    return str(uuid.uuid5(NS, etiqueta))


def iso(dt: datetime) -> str:
    """UTC con 'Z', redondeado al minuto (como lo mostraría el backend)."""
    return dt.astimezone(timezone.utc).replace(second=0, microsecond=0).strftime("%Y-%m-%dT%H:%M:%SZ")


def minutos(n: float) -> timedelta:
    return timedelta(minutes=round(n))


def siguiente_habil(d: date) -> date:
    while d.weekday() == 6:  # domingo
        d += timedelta(days=1)
    return d


def a_horario_laboral(dt: datetime, rng: random.Random) -> datetime:
    """Mueve un momento fuera de horario (19:00–07:00 o domingo) a la mañana hábil siguiente."""
    local = dt.astimezone(TZ)
    if local.weekday() != 6 and 7 <= local.hour < 19:
        return dt
    dia = local.date()
    if local.hour >= 19 or local.weekday() == 6:
        dia += timedelta(days=1)
    dia = siguiente_habil(dia)
    return datetime.combine(dia, time(7, 0), TZ) + minutos(rng.randint(30, 180))


def ventana_en(dia: date, rng: random.Random, duracion: int, hora_min: float = 7, hora_max: float = 16):
    dia = siguiente_habil(dia)
    media_hora = rng.randint(int(hora_min * 2), int(hora_max * 2))
    inicio = datetime.combine(dia, time(media_hora // 2, 30 * (media_hora % 2)), TZ)
    return inicio, inicio + minutos(duracion)


def elegir(rng: random.Random, pesos: dict) -> str:
    return rng.choices(list(pesos), weights=list(pesos.values()))[0]


# ---------------------------------------------------------------------------
# Catálogos
# ---------------------------------------------------------------------------
def construir_catalogos(seed: dict, rng: random.Random) -> dict:
    usuarios = []
    for u in seed["usuarios"]:
        limpio = {k: v for k, v in u.items() if k != "password"}
        usuarios.append(copy.deepcopy(limpio))
    tecnicos = []
    for n, (tid, nombre, tarde, foto, falla, reinc, nota) in enumerate(TECNICOS):
        if tid is None:
            tid = uid(f"tecnico-{nombre}")
            slug = nombre.lower().split()[0].replace("á", "a").replace("é", "e").replace("í", "i")
            usuarios.append({
                "id": tid, "email": f"{slug}.tecnico@fieldflow.demo",
                "perfil": {"id": tid, "nombre": nombre, "rol": "tecnico", "telefono": f"+57 300 000 00{10 + n:02d}"},
            })
        tecnicos.append({"id": tid, "nombre": nombre, "tarde": tarde, "foto": foto,
                         "visita_fallida": falla, "reincidencia": reinc, "nota_generica": nota})

    clientes = copy.deepcopy(seed["clientes"])
    sedes = copy.deepcopy(seed["sedes"])
    equipos = []
    for e in seed["equipos"]:
        e = copy.deepcopy(e)
        e["_tipo"] = TIPO_POR_NOMBRE_SEED.get(e["nombre"], "ascensor")
        equipos.append(e)

    for c, (nombre, contacto, nombres_sedes) in enumerate(CLIENTES_NUEVOS, start=1):
        cid = uid(f"cliente-{nombre}")
        dominio = nombre.lower().replace(" ", "").replace("á", "a").replace("é", "e")
        clientes.append({"id": cid, "nombre": nombre, "contacto": contacto,
                         "telefono": f"+57 601 555 02{c:02d}", "email": f"mantenimiento@{dominio}.demo"})
        for s, nombre_sede in enumerate(nombres_sedes, start=1):
            sedes.append({
                "id": uid(f"sede-{nombre}-{nombre_sede}"), "cliente_id": cid, "nombre": nombre_sede,
                "direccion": f"Calle {rng.randint(10, 170)} #{rng.randint(5, 99)}-{rng.randint(10, 90)}",
                "referencia": rng.choice(["Ingreso por portería principal", "Preguntar por el jefe de mantenimiento",
                                          "Cuarto técnico en el sótano", "Anunciarse en la caseta de seguridad"]),
                "ciudad": rng.choice(CIUDADES), "zona_horaria": "America/Bogota",
            })

    # Equipos sintéticos: 3 a 6 por sede nueva, más dos en cada sede del seed.
    criticidades = ["critica", "alta", "alta", "media", "media", "media", "baja"]
    contador = 0
    for sede in sedes:
        nuevos = 2 if sede["id"].startswith("00000000-") else rng.randint(3, 6)
        for _ in range(nuevos):
            contador += 1
            tipo = rng.choice(list(TIPOS_EQUIPO))
            marca, modelo = rng.choice(TIPOS_EQUIPO[tipo]["marcas"])
            equipos.append({
                "id": uid(f"equipo-{contador}"), "sede_id": sede["id"],
                "nombre": rng.choice(TIPOS_EQUIPO[tipo]["nombres"]), "marca": marca, "modelo": modelo,
                "numero_serie": f"SY-{tipo[:3].upper()}-{1000 + contador}",
                "criticidad": rng.choice(criticidades), "_tipo": tipo,
            })
    return {"usuarios": usuarios, "tecnicos": tecnicos, "clientes": clientes, "sedes": sedes, "equipos": equipos}


# ---------------------------------------------------------------------------
# Simulación
# ---------------------------------------------------------------------------
class Simulacion:
    def __init__(self, seed: dict, rng: random.Random):
        self.rng = rng
        self.base = seed
        self.cat = construir_catalogos(seed, rng)
        self.tipos = {t["codigo"]: t for t in seed["tipos_servicio"]}
        self.plantillas = {p["tipo_servicio_id"]: p for p in seed["checklist_plantillas"]}
        self.sedes = {s["id"]: s for s in self.cat["sedes"]}
        self.equipos = {e["id"]: e for e in self.cat["equipos"]}
        self.tecnicos = {t["id"]: t for t in self.cat["tecnicos"]}
        self.ahora = datetime.fromisoformat(PARAMS["ahora_local"]).replace(tzinfo=TZ)
        self.inicio = self.ahora - timedelta(weeks=PARAMS["semanas"])
        self.agenda = {t["id"]: [] for t in self.cat["tecnicos"]}  # ventanas ocupadas por técnico
        self.horometro = {e["id"]: (rng.randint(1000, 9000), {"critica": 16, "alta": 10, "media": 6, "baja": 3}[e["criticidad"]])
                          for e in self.cat["equipos"]}
        self.ots, self.asignaciones, self.historial, self.ejecuciones = [], [], [], []
        self.cola = []  # (creado_en, orden, especificación)
        self.orden = 0

    # ----- planificación de OTs base -----
    def planificar(self) -> None:
        rng = self.rng
        for e in self.cat["equipos"]:
            frecuencia = PARAMS["frecuencia_preventiva_dias"][e["criticidad"]]
            proxima = self.inicio + timedelta(days=rng.randint(0, frecuencia - 1))
            while proxima <= self.ahora + timedelta(days=7):
                creada = proxima - timedelta(days=rng.randint(5, 9))
                if self.inicio <= creada <= self.ahora:
                    self.encolar(creada, {"tipo": "PREVENTIVO", "equipo_id": e["id"], "origen": "preventivo",
                                          "planificada": proxima.date()})
                proxima += timedelta(days=frecuencia)
            tasa = PARAMS["correctivas_por_semana"][e["criticidad"]]
            semanas = (self.ahora - self.inicio).days / 7
            for _ in range(self.poisson(tasa * semanas)):
                creada = self.inicio + timedelta(seconds=rng.uniform(0, (self.ahora - self.inicio).total_seconds()))
                creada = a_horario_laboral(creada, rng) if rng.random() < 0.85 else creada
                if creada <= self.ahora:
                    origen = "interno" if rng.random() < PARAMS["prob_interna"] else "solicitud_cliente"
                    self.encolar(creada, {"tipo": "CORRECTIVO", "equipo_id": e["id"], "origen": origen})
        self.anclas()

    def anclas(self) -> None:
        """OTs fijas para que haya ejemplos de cada estado abierto en el último momento."""
        hoy = self.ahora.date()
        criticos = sorted((e for e in self.cat["equipos"] if e["criticidad"] in ("critica", "alta")), key=lambda e: e["id"])
        a, b, c, d, e = criticos[0], criticos[1], criticos[2], criticos[3], criticos[4]
        en = lambda h, m: datetime.combine(hoy, time(h, m), TZ)
        self.encolar(en(8, 10), {"tipo": "CORRECTIVO", "equipo_id": a["id"], "origen": "solicitud_cliente",
                                 "forzar": {"retraso_asignar_h": 1.0, "ventana": (en(17, 30), en(19, 30)),
                                            "inicio_offset": 5, "viaje": 30, "sin_incidentes": True}})   # en_camino
        self.encolar(en(7, 40), {"tipo": "PREVENTIVO", "equipo_id": b["id"], "origen": "preventivo",
                                 "forzar": {"retraso_asignar_h": 1.0, "ventana": (en(16, 30), en(17, 30)),
                                            "inicio_offset": 10, "viaje": 25, "duracion_real": 75,
                                            "sin_incidentes": True}})                                     # en_ejecucion
        self.encolar(en(16, 45), {"tipo": "CORRECTIVO", "equipo_id": c["id"], "origen": "solicitud_cliente",
                                  "forzar": {"retraso_asignar_h": 2.0}})                                  # pendiente
        self.encolar(en(9, 15), {"tipo": "CORRECTIVO", "equipo_id": d["id"], "origen": "solicitud_cliente",
                                 "forzar": {"retraso_asignar_h": 0.5, "ventana": (en(14, 0), en(16, 0)),
                                            "reprogramar_antes": en(11, 0), "confirmar_h": 30}})          # reprogramada
        self.encolar(en(7, 5), {"tipo": "CORRECTIVO", "equipo_id": e["id"], "origen": "solicitud_cliente",
                                "forzar": {"retraso_asignar_h": 1.0, "ventana": (en(14, 0), en(16, 0)),
                                           "inicio_offset": 5, "viaje": 30, "duracion_real": 100,
                                           "sin_incidentes": True, "sin_foto": True, "revision_h": 3}})   # pendiente_conformidad

    def poisson(self, lam: float) -> int:
        limite, k, p = math.exp(-lam), 0, 1.0
        while True:
            p *= self.rng.random()
            if p <= limite:
                return k
            k += 1

    def encolar(self, creada: datetime, spec: dict) -> None:
        self.orden += 1
        heapq.heappush(self.cola, (creada, self.orden, spec))

    # ----- agenda -----
    def libre(self, tecnico_id: str, ini: datetime, fin: datetime) -> bool:
        return all(fin <= a or ini >= b for a, b in self.agenda[tecnico_id])

    def reservar(self, dia: date, duracion: int, excluir: str | None = None, forzada=None):
        """Devuelve (inicio, fin, técnico) sin solapamiento; si no hay hueco, prueba el día siguiente."""
        rng = self.rng
        for intento in range(8):
            if forzada:
                ini, fin = forzada
            else:
                ini, fin = ventana_en(dia + timedelta(days=intento), rng, duracion)
            candidatos = [t for t in self.tecnicos if t != excluir]
            rng.shuffle(candidatos)
            for t in candidatos:
                if self.libre(t, ini, fin):
                    self.agenda[t].append((ini, fin))
                    return ini, fin, t
            if forzada:
                forzada = None
        raise RuntimeError("No se encontró agenda libre")

    def liberar(self, tecnico_id: str, ini: datetime, fin: datetime) -> None:
        if (ini, fin) in self.agenda[tecnico_id]:
            self.agenda[tecnico_id].remove((ini, fin))

    # ----- registro -----
    def evento(self, ot: dict, evento: str, anterior: str, nuevo: str, cuando: datetime, actor: str,
               motivo_codigo: str | None = None) -> bool:
        """Registra el evento si ocurrió antes de 'ahora'. Devuelve False si queda en el futuro."""
        if cuando > self.ahora:
            return False
        ot["_ultimo"] = max(ot.get("_ultimo", cuando), cuando)
        motivo = self.rng.choice(MOTIVOS[motivo_codigo]) if motivo_codigo else None
        self.historial.append({
            "ot_id": ot["id"], "estado_anterior": anterior, "estado_nuevo": nuevo, "evento": evento,
            "motivo": motivo, "actor_id": actor, "ocurrido_en": iso(cuando), "motivo_codigo": motivo_codigo,
        })
        ot["estado"] = nuevo
        return True

    def nueva_asignacion(self, ot: dict, tecnico_id: str, colaborador: bool = True) -> dict:
        a = {"id": uid(f"asig-{ot['codigo']}-{len(self.asignaciones)}"), "ot_id": ot["id"],
             "tecnico_id": tecnico_id, "es_dueno": True, "activa": True}
        self.asignaciones.append(a)
        if colaborador and self.rng.random() < PARAMS["prob_colaborador"]:
            otro = self.rng.choice([t for t in self.tecnicos if t != tecnico_id])
            self.asignaciones.append({"id": uid(f"asig-{ot['codigo']}-{len(self.asignaciones)}"), "ot_id": ot["id"],
                                      "tecnico_id": otro, "es_dueno": False, "activa": True})
        return a

    def cerrar_asignaciones(self, ot: dict) -> None:
        for a in self.asignaciones:
            if a["ot_id"] == ot["id"]:
                a["activa"] = False

    def fijar_ventana(self, ot: dict, ini: datetime, fin: datetime) -> None:
        local_ini, local_fin = ini.astimezone(TZ), fin.astimezone(TZ)
        ot["fecha"] = local_ini.date().isoformat()
        ot["hora_inicio"] = local_ini.strftime("%H:%M")
        ot["hora_fin"] = local_fin.strftime("%H:%M")

    # ----- ejecución -----
    def checklist(self, ot: dict, completos: int | None, eq: dict, cuando: datetime) -> list[dict]:
        rng = self.rng
        items = self.plantillas[ot["tipo_servicio_id"]]["items"]
        salida = []
        for i, item in enumerate(items):
            hecho = completos is None or i < completos
            fila = {"item_id": item["id"], "etiqueta": item["etiqueta"], "tipo": item["tipo"],
                    "resultado": None, "valor": None, "observacion": None, "completado": hecho}
            if hecho:
                if item["tipo"] == "booleano":
                    fila["resultado"] = rng.choice(["Sí", "SI"]) if rng.random() < PARAMS["prob_variante_si"] else "si"
                elif item["tipo"] == "numero":
                    if "horómetro" in item["etiqueta"].lower():
                        valor = self.lectura_horometro(eq["id"], cuando)
                    elif "voltaje" in item["etiqueta"].lower():
                        valor = round(rng.gauss(220, 4))
                    else:
                        _, _, media, desvio = TIPOS_EQUIPO[eq["_tipo"]]["medicion"]
                        valor = round(rng.gauss(media, desvio), 1)
                    fila["valor"] = valor
                    fila["resultado"] = str(valor)
                else:
                    fila["resultado"] = rng.choice(["Sin recomendaciones", "Revisar en 3 meses",
                                                    "Programar cambio de filtros"])
            salida.append(fila)
        return salida

    def lectura_horometro(self, equipo_id: str, cuando: datetime) -> int:
        base, por_dia = self.horometro[equipo_id]
        return int(base + por_dia * (cuando - self.inicio).total_seconds() / 86400)

    def mediciones(self, ot: dict, eq: dict, cuando: datetime) -> list[dict]:
        rng = self.rng
        if ot["_tipo"] == "PREVENTIVO":
            nombre, unidad, valor = "Horómetro", "h", str(self.lectura_horometro(eq["id"], cuando))
        else:
            nombre, unidad, media, desvio = TIPOS_EQUIPO[eq["_tipo"]]["medicion"]
            valor = str(round(rng.gauss(media, desvio), 1))
        if rng.random() < PARAMS["prob_medicion_no_numerica"]:
            valor = rng.choice([f"{valor} {unidad}", "N/A"])
        return [{"nombre": nombre, "valor": valor, "unidad": unidad}]

    def fotos(self, ejecucion_id: str, codigo: str, n_ejec: int, desde: datetime, hasta: datetime,
              cantidad: int, momentos: list[str]) -> list[dict]:
        rng = self.rng
        salida = []
        for i in range(cantidad):
            capturada = desde + (hasta - desde) * ((i + 1) / (cantidad + 1))
            capturada = capturada.replace(second=0, microsecond=0)
            salida.append({
                "id": uid(f"evid-{codigo}-{n_ejec}-{i}"), "ejecucion_id": ejecucion_id,
                "storage_path": f"evidencias/sintetico/{codigo}/{n_ejec}-{i + 1}.jpg", "mime_type": "image/jpeg",
                "ancho": 1600, "alto": 1200, "bytes": rng.randint(180_000, 900_000),
                "capturada_en": iso(capturada), "subida_en": iso(capturada + minutos(rng.randint(0, 3))),
                "momento": momentos[i] if i < len(momentos) else "otro",
            })
        return salida

    def abrir_ejecucion(self, ot: dict, tecnico_id: str, inicio: datetime) -> dict:
        n = 1 + sum(1 for e in self.ejecuciones if e["ot_id"] == ot["id"])
        ejec = {"id": uid(f"ejec-{ot['codigo']}-{n}"), "ot_id": ot["id"], "tecnico_id": tecnico_id,
                "numero_ejecucion": n, "iniciada_en": iso(inicio), "cerrada_en": None, "notas": None,
                "observaciones": None, "mediciones": [], "checklist": [], "evidencias": [], "conformidad": None,
                "estado_operativo": None}
        self.ejecuciones.append(ejec)
        return ejec

    # ----- ciclo de vida de una OT -----
    def simular(self, creada: datetime, spec: dict) -> None:
        rng, f = self.rng, spec.get("forzar", {})
        eq = self.equipos[spec["equipo_id"]]
        sede = self.sedes[eq["sede_id"]]
        tipo = self.tipos[spec["tipo"]]
        sintoma, componente, accion = rng.choice(TIPOS_EQUIPO[eq["_tipo"]]["fallas"])
        if spec["tipo"] == "CORRECTIVO":
            prioridad = {"critica": "critica", "alta": rng.choice(["alta", "alta", "critica", "media"]),
                         "media": rng.choice(["media", "media", "alta", "baja"]), "baja": rng.choice(["baja", "media"])}[eq["criticidad"]]
            if spec.get("sintoma"):
                sintoma, componente, accion = spec["sintoma"]
            descripcion = spec.get("descripcion") or f"{eq['nombre']}: {sintoma}. Reportado por {rng.choice(QUIEN_REPORTA)}."
            duracion = rng.choice([90, 120, 120, 150, 180])
        else:
            prioridad = rng.choice(["media", "media", "baja", "alta"])
            descripcion = f"Inspección preventiva de {eq['nombre'].lower()} según plan."
            duracion = rng.choice([45, 60, 60, 90])
        codigo_tmp = f"tmp-{self.orden}-{len(self.ots)}"
        ot = {"id": uid(f"ot-{codigo_tmp}-{creada.isoformat()}"), "codigo": codigo_tmp,
              "cliente_id": sede["cliente_id"], "sede_id": sede["id"], "equipo_id": eq["id"],
              "tipo_servicio_id": tipo["id"], "prioridad": prioridad, "estado": "pendiente",
              "descripcion": descripcion, "fecha": None, "hora_inicio": None, "hora_fin": None,
              "duracion_min": duracion, "creado_en": iso(creada), "origen": spec["origen"],
              "ot_origen_id": spec.get("ot_origen_id"), "_tipo": spec["tipo"],
              "_falla": (sintoma, componente, accion)}
        self.ots.append(ot)

        # Cancelación antes de asignar.
        if not f and rng.random() < PARAMS["prob_cancelar_pendiente"]:
            self.evento(ot, "cancelar", "pendiente", "cancelada", creada + timedelta(hours=rng.uniform(1, 30)),
                        ADMIN_ID, rng.choice(["duplicada", "cliente_desiste"]))
            return

        # Asignación y ventana.
        if "retraso_asignar_h" in f:
            asignada_en = creada + timedelta(hours=f["retraso_asignar_h"])
            dia = asignada_en.astimezone(TZ).date()
        elif spec["tipo"] == "CORRECTIVO":
            espera_h = {"critica": rng.uniform(0.3, 3), "alta": rng.uniform(1, 12),
                        "media": rng.uniform(3, 30), "baja": rng.uniform(12, 60)}[prioridad]
            asignada_en = a_horario_laboral(creada + timedelta(hours=espera_h), rng)
            dias = {"critica": 0, "alta": rng.randint(0, 1), "media": rng.randint(1, 3), "baja": rng.randint(2, 5)}[prioridad]
            dia = asignada_en.astimezone(TZ).date() + timedelta(days=dias)
            if dias == 0 and asignada_en.astimezone(TZ).hour >= 14:
                dia += timedelta(days=1)
        else:
            asignada_en = a_horario_laboral(creada + timedelta(hours=rng.uniform(2, 40)), rng)
            dia = spec.get("planificada") or (asignada_en.astimezone(TZ).date() + timedelta(days=2))
        ini, fin, tecnico_id = self.reservar(dia, duracion, forzada=f.get("ventana"))
        while ini <= asignada_en:  # la ventana tiene que quedar después de asignar
            self.liberar(tecnico_id, ini, fin)
            ini, fin, tecnico_id = self.reservar(ini.astimezone(TZ).date() + timedelta(days=1), duracion)
        if not self.evento(ot, "asignar", "pendiente", "asignada", asignada_en, ADMIN_ID):
            self.liberar(tecnico_id, ini, fin)
            return
        self.fijar_ventana(ot, ini, fin)
        asig = self.nueva_asignacion(ot, tecnico_id, colaborador=not f)

        visita = 0
        while True:
            visita += 1
            tecnico = self.tecnicos[asig["tecnico_id"]]
            sin_incidentes = f.get("sin_incidentes", False) or visita >= 4  # tope de visitas por OT

            # Cancelación o cambios de agenda antes de viajar.
            if not f and visita == 1 and rng.random() < PARAMS["prob_cancelar_asignada"]:
                cuando = asignada_en + (ini - asignada_en) * rng.uniform(0.2, 0.9)
                if self.evento(ot, "cancelar", "asignada", "cancelada", cuando, ADMIN_ID, "cliente_desiste"):
                    self.cerrar_asignaciones(ot)
                return
            if not f and rng.random() < PARAMS["prob_mover_agenda"]:
                base = ot["_ultimo"]  # después de la última asignación o confirmación de agenda
                cuando = base + (ini - base) * rng.uniform(0.3, 0.9)
                if cuando <= self.ahora:
                    self.liberar(asig["tecnico_id"], ini, fin)
                    ini, fin, nuevo = self.reservar(ini.astimezone(TZ).date() + timedelta(days=rng.randint(0, 1)), duracion)
                    while ini <= cuando:
                        self.liberar(nuevo, ini, fin)
                        ini, fin, nuevo = self.reservar(ini.astimezone(TZ).date() + timedelta(days=1), duracion)
                    self.evento(ot, "mover_agenda", "asignada", "asignada", cuando, ADMIN_ID)
                    self.fijar_ventana(ot, ini, fin)
                    if nuevo != asig["tecnico_id"]:
                        asig["activa"] = False
                        asig = self.nueva_asignacion(ot, nuevo, colaborador=False)
                        tecnico = self.tecnicos[nuevo]
            reprog_antes = f.get("reprogramar_antes")
            if reprog_antes or (not f and visita == 1 and rng.random() < PARAMS["prob_reprogramar_antes_de_viajar"]):
                cuando = reprog_antes or max(asignada_en + minutos(30), ini - timedelta(hours=rng.uniform(2, 30)))
                codigo_motivo = "cliente_no_disponible" if (reprog_antes or rng.random() < 0.6) else "cambio_prioridad"
                if not self.evento(ot, "reprogramar", "asignada", "reprogramada", cuando, ADMIN_ID, codigo_motivo):
                    return
                ini, fin, asig, ok = self.reagendar(ot, asig, ini, fin, cuando, duracion, f.get("confirmar_h"))
                if not ok:
                    return
                f = {}  # después de la ancla, la OT sigue su curso normal
                continue

            # Viaje e inicio de trabajo.
            if "inicio_offset" in f:
                offset = f["inicio_offset"]
            else:
                largo = (fin - ini).total_seconds() / 60
                sorteo = rng.random()
                if sorteo < tecnico["tarde"]:
                    offset = largo + rng.randint(5, 60)           # empieza después de la ventana
                elif sorteo < tecnico["tarde"] + 0.04:
                    offset = -rng.randint(5, 15)                   # empieza antes de la ventana
                else:
                    offset = rng.randint(0, int(min(45, largo - 10)))
            inicio_trabajo = ini + minutos(offset)
            viaje = minutos(f.get("viaje", rng.randint(20, 50)))
            sale = max(inicio_trabajo - viaje, ot["_ultimo"] + minutos(5))  # no se viaja antes de asignar
            inicio_trabajo = max(inicio_trabajo, sale + minutos(10))
            if not self.evento(ot, "iniciar_viaje", "asignada", "en_camino", sale, asig["tecnico_id"]):
                return
            if not sin_incidentes and rng.random() < PARAMS["prob_sin_acceso"]:
                cuando = inicio_trabajo
                if not self.evento(ot, "reprogramar", "en_camino", "reprogramada", cuando, ADMIN_ID, "sin_acceso"):
                    return
                ini, fin, asig, ok = self.reagendar(ot, asig, ini, fin, cuando, duracion)
                if not ok:
                    return
                continue
            if not self.evento(ot, "iniciar_trabajo", "en_camino", "en_ejecucion", inicio_trabajo, asig["tecnico_id"]):
                return
            ejec = self.abrir_ejecucion(ot, asig["tecnico_id"], inicio_trabajo)

            factor = math.exp(rng.gauss(math.log(0.95), 0.35) if spec["tipo"] == "CORRECTIVO" else rng.gauss(0, 0.2))
            real = f.get("duracion_real") or max(20, min(duracion * 3, duracion * factor))
            fin_trabajo = inicio_trabajo + minutos(real)

            # Visita fallida: se interrumpe y se reprograma (la evidencia se conserva).
            prob_falla = tecnico["visita_fallida"] if spec["tipo"] == "CORRECTIVO" else 0.03
            if not sin_incidentes and rng.random() < prob_falla:
                cuando = inicio_trabajo + minutos(rng.randint(20, max(25, int(min(80, real)))))
                codigo_motivo = elegir(rng, {"falta_repuesto": 0.55, "requiere_otro_tecnico": 0.30, "clima_o_seguridad": 0.15})
                if cuando > self.ahora:  # la interrupción todavía no ocurrió: sigue en ejecución
                    self.avance_parcial(ot, ejec, eq, inicio_trabajo, tecnico)
                    return
                total = len(self.plantillas[ot["tipo_servicio_id"]]["items"])
                ejec["checklist"] = self.checklist(ot, rng.randint(1, total - 1), eq, cuando)
                ejec["notas"] = {"falta_repuesto": f"Falta repuesto: {componente}. Se solicitó al proveedor.",
                                 "requiere_otro_tecnico": f"Se requiere un especialista para revisar {componente}.",
                                 "clima_o_seguridad": "Se suspende el trabajo por condiciones inseguras."}[codigo_motivo]
                if rng.random() < tecnico["foto"]:
                    ejec["evidencias"] = self.fotos(ejec["id"], ot["codigo"], ejec["numero_ejecucion"],
                                                    inicio_trabajo, cuando, 1, ["antes"])
                self.evento(ot, "reprogramar", "en_ejecucion", "reprogramada", cuando, ADMIN_ID, codigo_motivo)
                ejec["cerrada_en"] = iso(cuando)
                excluir = asig["tecnico_id"] if codigo_motivo == "requiere_otro_tecnico" else None
                dias_extra = {"falta_repuesto": rng.randint(2, 6), "requiere_otro_tecnico": rng.randint(1, 3),
                              "clima_o_seguridad": rng.randint(1, 2)}[codigo_motivo]
                ini, fin, asig, ok = self.reagendar(ot, asig, ini, fin, cuando, duracion, dias=dias_extra, excluir=excluir)
                if not ok:
                    return
                continue

            # Trabajo completo: conformidad, cierre de la ejecución y revisión del admin.
            resultado = elegir(rng, PARAMS["conformidad"]) if not sin_incidentes else "conforme"
            if fin_trabajo > self.ahora:
                self.avance_parcial(ot, ejec, eq, inicio_trabajo, tecnico)
                return
            self.completar(ot, ejec, eq, tecnico, inicio_trabajo, fin_trabajo, resultado, sin_foto=f.get("sin_foto", False))
            if not self.evento(ot, "completar_trabajo", "en_ejecucion", "pendiente_conformidad", fin_trabajo,
                               asig["tecnico_id"]):
                return
            if "revision_h" in f:
                revision = fin_trabajo + timedelta(hours=f["revision_h"])
            else:
                revision = a_horario_laboral(fin_trabajo + minutos(rng.randint(10, 20 * 60)), rng)
            if resultado == "no_conforme":
                if not self.evento(ot, "rechazo_conformidad", "pendiente_conformidad", "en_ejecucion", revision,
                                   ADMIN_ID, "no_conforme"):
                    return
                retrabajo = self.abrir_ejecucion(ot, asig["tecnico_id"], revision)
                fin_retrabajo = a_horario_laboral(revision + timedelta(hours=rng.uniform(2, 26)), rng) + minutos(rng.randint(30, 90))
                if fin_retrabajo > self.ahora:
                    self.avance_parcial(ot, retrabajo, eq, revision, tecnico)
                    return
                self.completar(ot, retrabajo, eq, tecnico, revision, fin_retrabajo,
                               rng.choice(["conforme", "conforme_con_observaciones"]))
                if not self.evento(ot, "completar_trabajo", "en_ejecucion", "pendiente_conformidad", fin_retrabajo,
                                   asig["tecnico_id"]):
                    return
                revision = a_horario_laboral(fin_retrabajo + minutos(rng.randint(10, 12 * 60)), rng)
                resultado = retrabajo["conformidad"]["resultado"]
            if resultado == "sin_firma":
                cerrada = self.evento(ot, "cierre_sin_firma", "pendiente_conformidad", "finalizada", revision,
                                      ADMIN_ID, "sin_firma")
            else:
                cerrada = self.evento(ot, "finalizar", "pendiente_conformidad", "finalizada", revision, ADMIN_ID)
            if cerrada:
                self.derivadas(ot, eq, tecnico, revision)
            return

    def reagendar(self, ot, asig, ini, fin, desde, duracion, confirmar_h=None, dias=None, excluir=None):
        """`reprogramar` fija la nueva ventana y cierra las asignaciones; `confirmar_agenda` crea la nueva."""
        rng = self.rng
        self.liberar(asig["tecnico_id"], ini, fin)
        self.cerrar_asignaciones(ot)
        confirmar = a_horario_laboral(desde + timedelta(hours=confirmar_h or rng.uniform(2, 30)), rng)
        dia = confirmar.astimezone(TZ).date() + timedelta(days=dias if dias is not None else rng.randint(1, 3))
        nuevo_ini, nuevo_fin, tecnico_id = self.reservar(dia, duracion, excluir=excluir)
        self.fijar_ventana(ot, nuevo_ini, nuevo_fin)
        if not self.evento(ot, "confirmar_agenda", "reprogramada", "asignada", confirmar, ADMIN_ID):
            return nuevo_ini, nuevo_fin, asig, False  # sigue reprogramada, sin técnico dueño activo
        return nuevo_ini, nuevo_fin, self.nueva_asignacion(ot, tecnico_id, colaborador=False), True

    def avance_parcial(self, ot, ejec, eq, inicio, tecnico) -> None:
        """Ejecución en curso en el último momento del conjunto: checklist a medias, nota y foto de inicio."""
        total = len(self.plantillas[ot["tipo_servicio_id"]]["items"])
        avance = max(1, min(total - 1, int(total * (self.ahora - inicio).total_seconds() / (ot["duracion_min"] * 60))))
        ejec["checklist"] = self.checklist(ot, avance, eq, self.ahora)
        sintoma, componente, accion = ot["_falla"]
        ejec["notas"] = (f"Diagnóstico en curso: se revisa {componente}." if ot["_tipo"] == "CORRECTIVO"
                         else "Inspección en curso.")
        if self.rng.random() < tecnico["foto"] and inicio + minutos(5) <= self.ahora:
            ejec["evidencias"] = ejec["evidencias"] + self.fotos(ejec["id"], ot["codigo"], ejec["numero_ejecucion"],
                                                                 inicio, inicio + minutos(10), 1, ["antes"])

    def completar(self, ot, ejec, eq, tecnico, inicio, fin, resultado, sin_foto: bool = False) -> None:
        rng = self.rng
        sintoma, componente, accion = ot["_falla"]
        ejec["checklist"] = self.checklist(ot, None, eq, fin)
        if rng.random() < tecnico["nota_generica"]:
            ejec["notas"] = rng.choice(NOTAS_GENERICAS)
        elif ot["_tipo"] == "CORRECTIVO":
            ejec["notas"] = f"Se realizó {accion} de {componente}. Equipo probado en operación."
        else:
            ejec["notas"] = "Inspección completa según checklist."
        ejec["observaciones"] = rng.choice([None, "Cliente informado del trabajo.", "Se dejó el área limpia."])
        ejec["mediciones"] = self.mediciones(ot, eq, fin)
        tipo = next(t for t in self.tipos.values() if t["id"] == ot["tipo_servicio_id"])
        previas = ejec["evidencias"]
        if not sin_foto and (not tipo["requiere_foto"] or rng.random() < tecnico["foto"]):
            cantidad = rng.choice([1, 2, 2, 3])
            momentos = ["antes", "despues"] if cantidad == 2 else (["antes", "otro", "despues"] if cantidad == 3 else ["despues"])
            ejec["evidencias"] = previas + self.fotos(ejec["id"], ot["codigo"], ejec["numero_ejecucion"], inicio, fin,
                                                      cantidad, momentos)
        registrada = fin - minutos(rng.randint(2, 8))
        sede = self.sedes[ot["sede_id"]]
        cliente = next(c for c in self.cat["clientes"] if c["id"] == sede["cliente_id"])
        comentario = {"sin_firma": rng.choice(COMENTARIO_SIN_FIRMA), "no_conforme": rng.choice(COMENTARIO_NO_CONFORME),
                      "conforme_con_observaciones": rng.choice(COMENTARIO_OBSERVACIONES)}.get(resultado)
        ejec["conformidad"] = {
            "id": uid(f"conf-{ot['codigo']}-{ejec['numero_ejecucion']}"),
            "firmante_nombre": None if resultado == "sin_firma" else cliente["contacto"],
            "firmante_cargo": None if resultado == "sin_firma" else rng.choice(["Jefe de mantenimiento", "Administrador",
                                                                                "Jefa de operaciones", "Supervisor"]),
            "resultado": resultado, "comentario": comentario,
            "firma_url": f"firmas/sintetico/{ot['codigo']}-{ejec['numero_ejecucion']}.png"
            if resultado in ("conforme", "conforme_con_observaciones") else None,
            "registrada_en": iso(registrada),
        }
        ejec["cerrada_en"] = iso(fin)
        pesos = dict(PARAMS["estado_equipo"])
        if resultado == "conforme_con_observaciones":
            pesos = {"operativo": 0.55, "con_observaciones": 0.40, "fuera_de_servicio": 0.05}
        ejec["estado_operativo"] = elegir(rng, pesos)

    def derivadas(self, ot, eq, tecnico, cerrada: datetime) -> None:
        """OTs que nacen de una OT cerrada: reincidencia (seguimiento) o hallazgo en una preventiva."""
        rng = self.rng
        if ot["_tipo"] == "CORRECTIVO" and rng.random() < tecnico["reincidencia"]:
            creada = a_horario_laboral(cerrada + timedelta(days=rng.uniform(3, 40)), rng)
            if creada <= self.ahora:
                sintoma, componente, accion = ot["_falla"]
                texto = f"{eq['nombre']}: vuelve a fallar ({sintoma})."
                if rng.random() < PARAMS["prob_vinculo_en_texto"]:
                    texto += f" Relacionada con {{codigo:{ot['id']}}}."
                self.encolar(creada, {"tipo": "CORRECTIVO", "equipo_id": eq["id"], "origen": "seguimiento",
                                      "ot_origen_id": ot["id"], "sintoma": ot["_falla"], "descripcion": texto})
        if ot["_tipo"] == "PREVENTIVO" and rng.random() < PARAMS["prob_hallazgo_en_preventiva"]:
            creada = cerrada + timedelta(hours=rng.uniform(0.5, 48))
            if creada <= self.ahora:
                falla = rng.choice(TIPOS_EQUIPO[eq["_tipo"]]["fallas"])
                self.encolar(creada, {"tipo": "CORRECTIVO", "equipo_id": eq["id"], "origen": "hallazgo_en_visita",
                                      "ot_origen_id": ot["id"], "sintoma": falla,
                                      "descripcion": f"Hallazgo en la preventiva {{codigo:{ot['id']}}}: {falla[0]}."})

    # ----- armado final -----
    def correr(self) -> None:
        self.planificar()
        while self.cola:
            creada, _, spec = heapq.heappop(self.cola)
            self.simular(creada, spec)
        self.numerar()

    def numerar(self) -> None:
        """Códigos correlativos por fecha de creación y referencias de texto resueltas."""
        self.ots.sort(key=lambda o: (o["creado_en"], o["id"]))
        codigos = {}
        for n, ot in enumerate(self.ots, start=1001):
            codigos[ot["id"]] = f"OT-2026-{n:04d}"
        for ot in self.ots:
            ot["codigo"] = codigos[ot["id"]]
            for oid, cod in codigos.items():
                ot["descripcion"] = ot["descripcion"].replace(f"{{codigo:{oid}}}", cod)
        for ejec in self.ejecuciones:
            cod = codigos[ejec["ot_id"]]
            for ev in ejec["evidencias"]:
                ev["storage_path"] = ev["storage_path"].replace(ev["storage_path"].split("/")[2], cod)
            if ejec["conformidad"] and ejec["conformidad"]["firma_url"]:
                ejec["conformidad"]["firma_url"] = f"firmas/sintetico/{cod}-{ejec['numero_ejecucion']}.png"

    def estado_equipos(self) -> dict:
        """B-02: último estado declarado por el técnico en una OT finalizada."""
        ultimo = {}
        cierres = {h["ot_id"]: h["ocurrido_en"] for h in self.historial if h["evento"] in ("finalizar", "cierre_sin_firma")}
        for ejec in self.ejecuciones:
            if ejec["ot_id"] in cierres and ejec["estado_operativo"]:
                ot = next(o for o in self.ots if o["id"] == ejec["ot_id"])
                marca = cierres[ejec["ot_id"]]
                if ot["equipo_id"] not in ultimo or marca >= ultimo[ot["equipo_id"]][0]:
                    ultimo[ot["equipo_id"]] = (marca, ejec["estado_operativo"])
        return ultimo

    def armar(self, con_propuestas: bool) -> dict:
        estados = self.estado_equipos()
        equipos = []
        for e in self.cat["equipos"]:
            limpio = {k: v for k, v in e.items() if not k.startswith("_")}
            if con_propuestas:
                marca, estado = estados.get(e["id"], (None, None))
                limpio["estado_operativo"] = estado
                limpio["ultimo_mantenimiento_at"] = marca
            equipos.append(limpio)
        ots = []
        for o in self.ots:
            fila = {k: v for k, v in o.items() if not k.startswith("_")}
            if not con_propuestas:
                for campo in ("creado_en", "origen", "ot_origen_id"):
                    fila.pop(campo)
            ots.append(fila)
        historial = sorted(copy.deepcopy(self.historial), key=lambda h: (h["ocurrido_en"], h["ot_id"]))
        ejecuciones = sorted(copy.deepcopy(self.ejecuciones), key=lambda e: (e["iniciada_en"], e["ot_id"]))
        if not con_propuestas:
            for h in historial:
                h.pop("motivo_codigo")
            for e in ejecuciones:
                e.pop("estado_operativo")
                for ev in e["evidencias"]:
                    ev.pop("momento")
        return {
            "_meta": {
                "descripcion": "Datos SINTÉTICOS para pruebas de FieldFlow (DATOS-08). No son datos reales.",
                "sintetico": True,
                "generado_con": "docs/datos/scripts/generar_datos_prueba.py",
                "semilla": PARAMS["semilla"] if not hasattr(self, "semilla") else self.semilla,
                "fecha_base": self.ahora.date().isoformat(),
                "ahora_utc": iso(self.ahora),
                "version_contrato": "0.2.1",
                "incluye_propuestas": con_propuestas,
                "propuestas": ["B-01 creado_en", "B-02 estado_operativo y ultimo_mantenimiento_at",
                               "B-04 motivo_codigo", "B-06 origen y ot_origen_id", "B-11 momento de la foto"]
                if con_propuestas else [],
                "defectos_sembrados": [
                    "notas genéricas ('ok', 'sin novedad') según el perfil del técnico",
                    "respuestas booleanas 'Sí' o 'SI' en lugar de 'si'",
                    "mediciones con valor no numérico ('220 V', 'N/A')",
                    "motivos en texto libre con distintas redacciones",
                    "fotos faltantes en tipos que las requieren (las fotos son recomendadas en 0.2.1)",
                ],
                "nota": "Sin contraseñas: no sirve para iniciar sesión en el mock. Los nombres son ficticios.",
                "parametros": PARAMS,
            },
            "usuarios": self.cat["usuarios"], "clientes": self.cat["clientes"], "sedes": self.cat["sedes"],
            "equipos": equipos, "tipos_servicio": self.base["tipos_servicio"],
            "checklist_plantillas": self.base["checklist_plantillas"], "ordenes_trabajo": ots,
            "asignaciones": self.asignaciones, "historial": historial, "ejecuciones": ejecuciones,
        }


def main() -> int:
    parser = argparse.ArgumentParser(description="Genera datos de prueba sintéticos con la forma de seed.json")
    parser.add_argument("--seed-base", default=str(RUTA_SEED), help="seed.json con los catálogos de partida")
    parser.add_argument("--salida", default=str(SALIDA), help="carpeta de salida")
    parser.add_argument("--semilla", type=int, default=PARAMS["semilla"], help="semilla del generador aleatorio")
    args = parser.parse_args()
    with open(args.seed_base, encoding="utf-8") as fh:
        base = json.load(fh)
    sim = Simulacion(base, random.Random(args.semilla))
    sim.semilla = args.semilla
    sim.correr()
    salida = Path(args.salida)
    salida.mkdir(parents=True, exist_ok=True)
    for nombre, con in (("seed-sintetico.json", False), ("seed-sintetico-propuestas.json", True)):
        datos = sim.armar(con)
        with open(salida / nombre, "w", encoding="utf-8", newline="\n") as fh:  # \n también en Windows
            fh.write(json.dumps(datos, ensure_ascii=False, indent=1) + "\n")
        estados = {}
        for o in datos["ordenes_trabajo"]:
            estados[o["estado"]] = estados.get(o["estado"], 0) + 1
        print(f"{nombre}: {len(datos['ordenes_trabajo'])} OTs, {len(datos['ejecuciones'])} ejecuciones, "
              f"{len(datos['historial'])} eventos -> {dict(sorted(estados.items()))}")
    return 0


if __name__ == "__main__":
    # En Windows, la salida redirigida (a un archivo o a otro programa) usa cp1252 y no puede
    # escribir caracteres como la flecha →. En UTF-8 funciona igual en cualquier sistema.
    for flujo in (sys.stdout, sys.stderr):
        if hasattr(flujo, "reconfigure"):
            flujo.reconfigure(encoding="utf-8")
    sys.exit(main())
