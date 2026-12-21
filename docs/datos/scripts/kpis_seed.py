#!/usr/bin/env python3
"""Línea base de los indicadores de feat-datos (DATOS-03) sobre contract/seed.json.

Aplica las definiciones de docs/datos/metricas.md a los datos de demo que usa el
adaptador mock. Es reproducible: la fecha de referencia es el último momento
registrado en el seed (eventos, ejecuciones y conformidades), no la fecha del
sistema, así que dos ejecuciones sobre el mismo archivo dan el mismo resultado.

También lee los datos de prueba sintéticos (docs/datos/datos-prueba/), que tienen
la misma forma. Compatibilidad hacia adelante (no cambia la línea base actual):
- B-01: si la OT trae `creado_en`, K4 y K6 lo usan en vez del primer evento.
- B-02: si los equipos traen `estado_operativo`, se informa el estado actual.
- B-04: si el historial trae `motivo_codigo`, K7 arma el Pareto por código.
- B-06: si las OTs traen `origen` y `ot_origen_id`, K4 cuenta las vueltas por el
  vínculo con la OT original en lugar de usar la heurística de fechas.
- S-01: si el equipo pasa a ser opcional, una OT sin `equipo_id` marca el
  elemento "equipo" como "no aplica" (K1) y no se compara por equipo (K2, K4).

Uso (desde la raíz del repo, Python 3.9 o superior, sin dependencias):
    python3 docs/datos/scripts/kpis_seed.py
    python3 docs/datos/scripts/kpis_seed.py ruta/a/seed.json --json
"""
from __future__ import annotations

import argparse
import json
import math
import statistics
import sys
from collections import Counter, defaultdict
from datetime import date, datetime, time, timedelta, timezone
from pathlib import Path

try:
    from zoneinfo import ZoneInfo
except ImportError:  # Python < 3.9
    ZoneInfo = None

RUTA_SEED = Path(__file__).resolve().parents[3] / "contract" / "seed.json"

ESTADOS_ABIERTOS = {
    "pendiente", "asignada", "reprogramada", "en_camino", "en_ejecucion", "pendiente_conformidad",
}
ESTADOS_EN_CURSO = {"en_ejecucion", "pendiente_conformidad"}
EVENTOS_CIERRE = {"finalizar", "cierre_sin_firma"}
EVENTOS_AGENDA = {"asignar", "mover_agenda", "reprogramar", "confirmar_agenda"}  # fijan la ventana vigente
RESULTADOS_CON_FIRMA = {"conforme", "conforme_con_observaciones"}
RESULTADOS_CON_COMENTARIO = {"sin_firma", "no_conforme"}
VENTANA_REPETICION = timedelta(days=30)  # K4: ventana de 30 días para "volver al mismo equipo"
TOLERANCIA_HORARIO = timedelta(minutes=0)  # K3: tolerancia a acordar con el equipo
MOMENTO_REPROGRAMACION = {
    "asignada": "antes de viajar",
    "en_camino": "en camino (sin acceso)",
    "en_ejecucion": "durante la ejecución (visita fallida)",
}

# B-06 (propuesta): origen de la OT y vínculo con la OT original.
ORIGEN_SEGUIMIENTO = "seguimiento"        # continúa un trabajo que no se pudo terminar
ORIGEN_HALLAZGO = "hallazgo_en_visita"    # otro problema encontrado durante una visita

# K1: estados posibles de cada elemento del expediente.
COMPLETO, PENDIENTE, NO_APLICA = "completo", "pendiente", "no aplica"
ELEMENTO_FOTOS = 11                    # solo lo exige la variante estricta
ELEMENTOS_TECNICO = range(7, 12)       # checklist, notas, conformidad, firma y fotos


# ---------------------------------------------------------------------------
# Utilidades
# ---------------------------------------------------------------------------
def escribir_texto(ruta: Path, texto: str) -> None:
    """Escribe en UTF-8 y con saltos de línea \\n también en Windows: el archivo sale idéntico en cualquier sistema."""
    with open(ruta, "w", encoding="utf-8", newline="\n") as fh:
        fh.write(texto)


def parse_ts(valor: str) -> datetime:
    """Convierte una fecha ISO-8601 con 'Z' en datetime con zona UTC."""
    return datetime.fromisoformat(valor.replace("Z", "+00:00"))


def zona(nombre: str):
    """Zona horaria de la sede; respaldo UTC-5 (Bogotá no tiene horario de verano)."""
    if ZoneInfo is not None:
        try:
            return ZoneInfo(nombre)
        except Exception:  # tzdata no disponible (p. ej. Windows sin el paquete tzdata)
            pass
    return timezone(timedelta(hours=-5))


def vacio(valor) -> bool:
    return valor is None or (isinstance(valor, str) and not valor.strip())


def porcentaje(num: int, den: int) -> str:
    return "sin datos" if den == 0 else f"{num}/{den} = {100 * num / den:.1f} %"


def percentil(valores: list[float], p: float) -> float:
    """Percentil por rango más cercano (sirve también con muestras muy pequeñas)."""
    ordenados = sorted(valores)
    rango = max(1, math.ceil(p / 100 * len(ordenados)))
    return ordenados[rango - 1]


def tramo_antiguedad(dias: float) -> str:
    if dias < 2:
        return "0–1 días"
    if dias < 4:
        return "2–3 días"
    if dias < 8:
        return "4–7 días"
    return "más de 7 días"


def es_seguimiento(ot: dict) -> bool:
    """OT que continúa otra (B-06). Con `ot_origen_id` y sin `origen`, se asume seguimiento:
    es la lectura prudente para K4, porque cuenta como vuelta en vez de esconderla."""
    if ot.get("origen") == ORIGEN_SEGUIMIENTO:
        return True
    return bool(ot.get("ot_origen_id")) and vacio(ot.get("origen"))


# ---------------------------------------------------------------------------
# Acceso a los datos del seed, con la misma forma que expone el contrato
# ---------------------------------------------------------------------------
class Datos:
    def __init__(self, seed: dict):
        self.seed = seed
        self.fecha_base = date.fromisoformat(seed["_meta"]["fecha_base"])
        self.sintetico = bool(seed["_meta"].get("sintetico"))
        self.clientes = {c["id"]: c for c in seed["clientes"]}
        self.sedes = {s["id"]: s for s in seed["sedes"]}
        self.equipos = {e["id"]: e for e in seed["equipos"]}
        self.tipos = {t["id"]: t for t in seed["tipos_servicio"]}
        self.plantillas = {p["tipo_servicio_id"]: p for p in seed["checklist_plantillas"]}
        self.ots = list(seed["ordenes_trabajo"])

        self.historial = defaultdict(list)
        for h in seed["historial"]:
            self.historial[h["ot_id"]].append(h)
        for eventos in self.historial.values():
            eventos.sort(key=lambda h: h["ocurrido_en"])

        self.ejecuciones = defaultdict(list)
        for e in seed["ejecuciones"]:
            self.ejecuciones[e["ot_id"]].append(e)
        for lista in self.ejecuciones.values():
            lista.sort(key=lambda e: e["numero_ejecucion"])

        self.asignaciones = defaultdict(list)
        for a in seed["asignaciones"]:
            self.asignaciones[a["ot_id"]].append(a)

        self.referencia = self._calcular_referencia()

    def _calcular_referencia(self) -> datetime:
        marcas = [parse_ts(h["ocurrido_en"]) for h in self.seed["historial"]]
        marcas += [parse_ts(ot["creado_en"]) for ot in self.seed["ordenes_trabajo"] if not vacio(ot.get("creado_en"))]
        for e in self.seed["ejecuciones"]:
            marcas.append(parse_ts(e["iniciada_en"]))
            if e.get("cerrada_en"):
                marcas.append(parse_ts(e["cerrada_en"]))
            if e.get("conformidad"):
                marcas.append(parse_ts(e["conformidad"]["registrada_en"]))
        return max(marcas)

    def tipo(self, ot: dict) -> dict:
        return self.tipos[ot["tipo_servicio_id"]]

    def equipo(self, ot: dict):
        """Equipo de la OT; None si la OT es sobre la sede (solo con la alternativa de equipo
        opcional de S-01). Un equipo referenciado que no está en el catálogo devuelve {}."""
        if vacio(ot.get("equipo_id")):
            return None
        return self.equipos.get(ot["equipo_id"], {})

    def ultima_ejecucion(self, ot: dict):
        lista = self.ejecuciones.get(ot["id"], [])
        return lista[-1] if lista else None

    def duenos(self, ot: dict) -> list[dict]:
        return [a for a in self.asignaciones.get(ot["id"], []) if a.get("es_dueno") and a.get("activa", True)]

    def eventos(self, ot: dict, nombre: str) -> list[dict]:
        return [h for h in self.historial.get(ot["id"], []) if h["evento"] == nombre]

    def derivadas(self, ot: dict) -> list[dict]:
        """OTs creadas a partir de esta (B-06: `ot_origen_id`). Vacío mientras no exista el campo."""
        return [o for o in self.ots if o.get("ot_origen_id") == ot["id"]]

    def fecha_ventana(self, ot: dict):
        """seed.json usa fechas relativas ('hoy', 'ayer') respecto de _meta.fecha_base.
        Una OT pendiente, sin agenda, no tiene fecha: devuelve None."""
        if vacio(ot.get("fecha")):
            return None
        if ot["fecha"] == "hoy":
            return self.fecha_base
        if ot["fecha"] == "ayer":
            return self.fecha_base - timedelta(days=1)
        return date.fromisoformat(ot["fecha"])

    def ventana(self, ot: dict):
        """Equivale a ventana_inicio / ventana_fin del contrato, en UTC (None si no hay agenda)."""
        dia = self.fecha_ventana(ot)
        if dia is None:
            return None
        tz = zona(self.sedes[ot["sede_id"]].get("zona_horaria") or "America/Bogota")
        inicio = datetime.combine(dia, time.fromisoformat(ot["hora_inicio"]), tz)
        fin = datetime.combine(dia, time.fromisoformat(ot["hora_fin"]), tz)
        return inicio.astimezone(timezone.utc), fin.astimezone(timezone.utc)

    def creacion(self, ot: dict):
        """Fecha de creación: `creado_en` si existe (B-01); si no, el primer evento del historial."""
        if not vacio(ot.get("creado_en")):
            return parse_ts(ot["creado_en"])
        eventos = self.historial.get(ot["id"], [])
        return parse_ts(eventos[0]["ocurrido_en"]) if eventos else None

    def tiene_campo(self, coleccion: str, campo: str) -> bool:
        return any(campo in fila for fila in self.seed.get(coleccion, []))


# ---------------------------------------------------------------------------
# Expediente de la OT (K1): estado de cada uno de los 11 elementos
# ---------------------------------------------------------------------------
def elementos_expediente(d: Datos, ot: dict) -> list[dict]:
    """Estado de los 11 elementos de la tabla de K1 en metricas.md: completo, pendiente o no aplica.

    El elemento 11 (fotos) usa la regla de la variante estricta; la variante MVP no lo exige.
    Solo se revisa la última ejecución hasta que exista B-03.
    """
    tipo = d.tipo(ot)
    ejec = d.ultima_ejecucion(ot) or {}
    conf = ejec.get("conformidad")
    resultado = (conf or {}).get("resultado")
    equipo = d.equipo(ot)
    checklist = ejec.get("checklist") or []
    fotos = [
        ev for ev in (ejec.get("evidencias") or [])
        if str(ev.get("mime_type", "image/")).startswith("image/")
    ]

    def estado(ok: bool, aplica: bool = True) -> str:
        if not aplica:
            return NO_APLICA
        return COMPLETO if ok else PENDIENTE

    filas = [
        ("cliente", estado(not vacio(d.clientes[ot["cliente_id"]].get("nombre")))),
        ("ubicación", estado(not vacio(d.sedes[ot["sede_id"]].get("direccion")))),
        ("equipo", estado(not vacio((equipo or {}).get("nombre")), aplica=equipo is not None)),
        ("trabajo a realizar", estado(bool(tipo) and not vacio(ot.get("descripcion")))),
        ("técnico", estado(bool(d.duenos(ot)))),
        ("historial (evento de cierre)",
         estado(any(h["evento"] in EVENTOS_CIERRE for h in d.historial.get(ot["id"], [])))),
        ("checklist",
         estado(bool(checklist) and all(item.get("completado") for item in checklist),
                aplica=ot["tipo_servicio_id"] in d.plantillas)),
        ("notas", estado(not vacio(ejec.get("notas")) or not vacio(ejec.get("observaciones")))),
        ("conformidad",
         estado(conf is not None
                and (resultado not in RESULTADOS_CON_COMENTARIO or not vacio(conf.get("comentario"))))),
        ("firma",
         estado(not vacio((conf or {}).get("firma_url")),
                aplica=bool(tipo.get("requiere_firma")) and (conf is None or resultado in RESULTADOS_CON_FIRMA))),
        ("fotos", estado(bool(fotos), aplica=bool(tipo.get("requiere_foto")))),
    ]
    return [{"n": n, "elemento": nombre, "estado": est} for n, (nombre, est) in enumerate(filas, start=1)]


# ---------------------------------------------------------------------------
# Indicadores
# ---------------------------------------------------------------------------
def k1_expediente_completo(d: Datos) -> dict:
    detalle = []
    for ot in d.ots:
        if ot["estado"] != "finalizada":
            continue
        elementos = elementos_expediente(d, ot)
        pendientes = [e for e in elementos if e["estado"] == PENDIENTE]
        detalle.append({
            "ot": ot["codigo"],
            "faltan_mvp": [e["elemento"] for e in pendientes if e["n"] != ELEMENTO_FOTOS],
            "faltan_estricta": [e["elemento"] for e in pendientes],
            "no_aplica": [e["elemento"] for e in elementos if e["estado"] == NO_APLICA],
            "elementos": elementos,
        })
    total = len(detalle)
    return {
        "universo": "OTs finalizadas",
        "variante_mvp": porcentaje(sum(not x["faltan_mvp"] for x in detalle), total),
        "variante_estricta": porcentaje(sum(not x["faltan_estricta"] for x in detalle), total),
        "detalle": detalle,
    }


def avance_expediente_en_curso(d: Datos) -> dict:
    """Vista del técnico (propuesta 7, no es un KPI): avance de los elementos 7 a 11 en las OTs
    en curso, con la misma regla de K1 y sin cambios de contrato."""
    detalle = []
    for ot in d.ots:
        if ot["estado"] not in ESTADOS_EN_CURSO:
            continue
        propios = [e for e in elementos_expediente(d, ot) if e["n"] in ELEMENTOS_TECNICO]
        aplicables = [e for e in propios if e["estado"] != NO_APLICA]
        completos = [e for e in aplicables if e["estado"] == COMPLETO]
        detalle.append({
            "ot": ot["codigo"],
            "estado": ot["estado"],
            "avance": f"{len(completos)} de {len(aplicables)}",
            "pendientes": [e["elemento"] for e in aplicables if e["estado"] == PENDIENTE],
            "no_aplica": [e["elemento"] for e in propios if e["estado"] == NO_APLICA],
        })
    return {
        "universo": "OTs en ejecución o pendientes de conformidad (elementos 7 a 11 del expediente)",
        "detalle": detalle,
    }


def k2_ficha_completa(d: Datos) -> dict:
    detalle = []
    for ot in d.ots:
        if not d.eventos(ot, "asignar"):
            continue
        cliente = d.clientes[ot["cliente_id"]]
        sede = d.sedes[ot["sede_id"]]
        equipo = d.equipo(ot)
        faltan = []
        if vacio(cliente.get("contacto")) and vacio(cliente.get("telefono")):
            faltan.append("contacto del cliente")
        if vacio(sede.get("direccion")) or vacio(sede.get("referencia")):
            faltan.append("dirección y referencia de la sede")
        if equipo is not None and (vacio(equipo.get("nombre")) or vacio(equipo.get("numero_serie"))):
            faltan.append("nombre y serie del equipo")
        if ot["tipo_servicio_id"] not in d.plantillas:
            faltan.append("plantilla de checklist del tipo de servicio")
        if vacio(ot.get("descripcion")):
            faltan.append("descripción")
        if vacio(ot.get("prioridad")):
            faltan.append("prioridad")
        if vacio(ot.get("fecha")) or vacio(ot.get("hora_inicio")) or vacio(ot.get("hora_fin")):
            faltan.append("ventana")
        detalle.append({"ot": ot["codigo"], "faltan": faltan})
    return {
        "universo": "OTs con evento 'asignar'",
        "resultado": porcentaje(sum(not x["faltan"] for x in detalle), len(detalle)),
        "detalle": detalle,
    }


def inicio_en_ventana_vigente(d: Datos, ot: dict):
    """Primer `iniciar_trabajo` posterior al último cambio de agenda (la visita de la ventana vigente)."""
    eventos = d.historial.get(ot["id"], [])
    cambios = [parse_ts(h["ocurrido_en"]) for h in eventos if h["evento"] in EVENTOS_AGENDA]
    desde = max(cambios) if cambios else None
    for h in eventos:
        if h["evento"] == "iniciar_trabajo" and (desde is None or parse_ts(h["ocurrido_en"]) >= desde):
            return parse_ts(h["ocurrido_en"])
    return None


def k3_cumplimiento_horario(d: Datos) -> dict:
    detalle = []
    for ot in d.ots:
        v = d.ventana(ot)
        inicio_real = inicio_en_ventana_vigente(d, ot) if v else None
        if inicio_real is None:
            continue
        v_ini, v_fin = v
        dentro = (v_ini - TOLERANCIA_HORARIO) <= inicio_real <= (v_fin + TOLERANCIA_HORARIO)
        detalle.append({
            "ot": ot["codigo"],
            "ventana_utc": f"{v_ini:%Y-%m-%d %H:%M}–{v_fin:%H:%M}",
            "inicio_utc": f"{inicio_real:%Y-%m-%d %H:%M}",
            "dentro": dentro,
            "minutos_desde_inicio_ventana": round((inicio_real - v_ini).total_seconds() / 60),
        })
    return {
        "universo": "OTs con un 'iniciar_trabajo' en su ventana vigente",
        "resultado": porcentaje(sum(x["dentro"] for x in detalle), len(detalle)),
        "detalle": detalle,
    }


def k4_primera_visita(d: Datos) -> dict:
    con_vinculo = d.tiene_campo("ordenes_trabajo", "ot_origen_id") or d.tiene_campo("ordenes_trabajo", "origen")
    detalle = []
    for ot in d.ots:
        if ot["estado"] != "finalizada" or d.tipo(ot).get("codigo") != "CORRECTIVO":
            continue
        if es_seguimiento(ot):
            continue  # se mide en la OT original
        cierres = [h for h in d.historial.get(ot["id"], []) if h["evento"] in EVENTOS_CIERRE]
        cierre = parse_ts(cierres[-1]["ocurrido_en"])
        inicios = d.eventos(ot, "iniciar_trabajo")
        inicio = parse_ts(inicios[0]["ocurrido_en"]) if inicios else None
        n_ejecuciones = len(d.ejecuciones.get(ot["id"], []))
        rechazo = bool(d.eventos(ot, "rechazo_conformidad"))
        reprog_tras_inicio = any(
            inicio is not None and parse_ts(h["ocurrido_en"]) > inicio for h in d.eventos(ot, "reprogramar")
        )
        # B-06: vuelta explícita (seguimiento) y otros problemas encontrados en la visita (hallazgos).
        derivadas = d.derivadas(ot)
        seguimientos = [o["codigo"] for o in derivadas if es_seguimiento(o)]
        hallazgos = [o["codigo"] for o in derivadas if o.get("origen") == ORIGEN_HALLAZGO]
        # Heurística sin B-06: otra OT correctiva del mismo equipo abierta en los 30 días siguientes al cierre.
        repite_por_creacion, repite_por_ventana = [], []
        for otra in d.ots:
            if otra["id"] == ot["id"] or vacio(ot.get("equipo_id")) or otra.get("equipo_id") != ot["equipo_id"]:
                continue
            if otra.get("ot_origen_id") == ot["id"]:
                continue  # ya clasificada por el vínculo de B-06
            if d.tipo(otra).get("codigo") != "CORRECTIVO":
                continue
            creada = d.creacion(otra)
            if creada is not None and cierre < creada <= cierre + VENTANA_REPETICION:
                repite_por_creacion.append(otra["codigo"])
            v = d.ventana(otra)
            if v and cierre < v[0] <= cierre + VENTANA_REPETICION:
                repite_por_ventana.append(otra["codigo"])
        base = n_ejecuciones <= 1 and not rechazo and not reprog_tras_inicio
        # Con B-06 la vuelta se cuenta solo por el vínculo; la heurística queda como referencia.
        primera = base and (not seguimientos if con_vinculo else not repite_por_creacion)
        detalle.append({
            "ot": ot["codigo"],
            "primera_visita": primera,
            "primera_visita_por_heuristica": base and not repite_por_creacion,
            "ejecuciones": n_ejecuciones,
            "ots_de_seguimiento": seguimientos,
            "ots_por_hallazgo": hallazgos,
            "otra_correctiva_por_fecha_de_creacion": repite_por_creacion,
            "otra_correctiva_por_fecha_de_ventana": repite_por_ventana,
            "en_observacion": (d.referencia - cierre) < VENTANA_REPETICION,
        })
    return {
        "universo": "OTs correctivas finalizadas (las de seguimiento se miden en la OT original)",
        "metodo": ("vínculo ot_origen_id (B-06); la heurística de 30 días se informa aparte" if con_vinculo
                   else "heurística de 30 días por equipo (los datos no tienen B-06)"),
        "resultado": porcentaje(sum(x["primera_visita"] for x in detalle), len(detalle)),
        "resultado_heuristica": porcentaje(sum(x["primera_visita_por_heuristica"] for x in detalle), len(detalle)),
        "detalle": detalle,
    }


def k5_desviacion_duracion(d: Datos) -> dict:
    """Solo visitas completas: abiertas con `iniciar_trabajo` y cerradas con `completar_trabajo`."""
    por_tipo = defaultdict(list)
    detalle = []
    interrumpidas = retrabajos = 0
    for ot in d.ots:
        inicios = {h["ocurrido_en"] for h in d.eventos(ot, "iniciar_trabajo")}
        completados = {h["ocurrido_en"] for h in d.eventos(ot, "completar_trabajo")}
        for ejec in d.ejecuciones.get(ot["id"], []):
            if not ejec.get("cerrada_en"):
                continue
            if ejec["iniciada_en"] not in inicios:
                retrabajos += 1        # la abrió `rechazo_conformidad`: su inicio no es el del trabajo
                continue
            if ejec["cerrada_en"] not in completados:
                interrumpidas += 1     # la cerró `reprogramar` o `cancelar`: no es un trabajo completo
                continue
            real = (parse_ts(ejec["cerrada_en"]) - parse_ts(ejec["iniciada_en"])).total_seconds() / 60
            plan = ot.get("duracion_min") or d.tipo(ot).get("duracion_estimada_min")
            desviacion = 100 * (real - plan) / plan
            codigo_tipo = d.tipo(ot)["codigo"]
            por_tipo[codigo_tipo].append(desviacion)
            detalle.append({
                "ot": ot["codigo"], "ejecucion": ejec["numero_ejecucion"], "tipo": codigo_tipo,
                "real_min": round(real), "plan_min": plan, "desviacion_pct": round(desviacion, 1),
            })
    resumen = {
        tipo: {"n": len(v), "mediana_pct": round(statistics.median(v), 1), "p90_pct": round(percentil(v, 90), 1)}
        for tipo, v in sorted(por_tipo.items())
    }
    return {"universo": "Visitas completas (iniciar_trabajo → completar_trabajo)", "por_tipo": resumen,
            "excluidas": {"interrumpidas": interrumpidas, "retrabajos": retrabajos}, "detalle": detalle}


def k6_antiguedad(d: Datos) -> dict:
    con_b01 = d.tiene_campo("ordenes_trabajo", "creado_en")
    detalle = []
    for ot in d.ots:
        if ot["estado"] not in ESTADOS_ABIERTOS:
            continue
        creada = d.creacion(ot)
        if creada is None:
            detalle.append({"ot": ot["codigo"], "estado": ot["estado"], "dias": None,
                            "tramo": "sin fecha de creación (brecha B-01)"})
            continue
        dias = (d.referencia - creada).total_seconds() / 86400
        detalle.append({"ot": ot["codigo"], "estado": ot["estado"], "dias": round(dias, 1),
                        "tramo": tramo_antiguedad(dias)})
    return {
        "universo": "OTs abiertas",
        "fuente_fecha": "creado_en (B-01)" if con_b01 else "primer evento del historial (aproximado)",
        "por_tramo": dict(Counter(x["tramo"] for x in detalle)),
        "detalle": detalle,
    }


def k7_reprogramacion(d: Datos) -> dict:
    programadas = [ot for ot in d.ots if d.eventos(ot, "asignar")]
    reprogramadas = [ot for ot in programadas if d.eventos(ot, "reprogramar")]
    eventos = [h for ot in reprogramadas for h in d.eventos(ot, "reprogramar")]
    motivos = Counter((h.get("motivo") or "(sin motivo)").strip() for h in eventos)
    con_b04 = d.tiene_campo("historial", "motivo_codigo")
    motivos_codigo = Counter(h.get("motivo_codigo") or "(sin código)" for h in eventos) if con_b04 else None
    momentos = Counter(MOMENTO_REPROGRAMACION.get(h["estado_anterior"], h["estado_anterior"]) for h in eventos)
    return {
        "universo": "OTs con evento 'asignar'",
        "resultado": porcentaje(len(reprogramadas), len(programadas)),
        "reprogramaciones": len(eventos),
        "por_momento": dict(momentos.most_common()),
        "motivos": dict(motivos.most_common()),
        "motivos_codigo": dict(motivos_codigo.most_common()) if con_b04 else "sin datos (brecha B-04)",
    }


def k8_conformidad(d: Datos) -> dict:
    resultados = Counter()
    for ot in d.ots:
        if ot["estado"] != "finalizada":
            continue
        ejec = d.ultima_ejecucion(ot)
        conf = (ejec or {}).get("conformidad")
        resultados[conf["resultado"] if conf else "(sin conformidad)"] += 1
    total = sum(resultados.values())
    return {
        "universo": "OTs finalizadas",
        "distribucion": {k: porcentaje(v, total) for k, v in sorted(resultados.items())},
    }


def estado_equipos(d: Datos) -> dict:
    """P8 del brief: estado actual del equipo. Solo con B-02 (`estado_operativo` en el equipo)."""
    if not d.tiene_campo("equipos", "estado_operativo"):
        return {"disponible": False, "nota": "sin datos (brecha B-02)"}
    conteo = Counter((e.get("estado_operativo") or "sin intervención registrada") for e in d.equipos.values())
    total = sum(conteo.values())
    return {
        "disponible": True,
        "universo": "equipos del catálogo",
        "distribucion": {k: porcentaje(v, total) for k, v in conteo.most_common()},
        "fuera_de_servicio": sorted(e["nombre"] + " · " + e["numero_serie"] for e in d.equipos.values()
                                    if e.get("estado_operativo") == "fuera_de_servicio"),
    }


def advertencias(d: Datos) -> list[str]:
    """Problemas de los datos que cambian los resultados o que conviene corregir."""
    avisos = []
    if d.sintetico:
        avisos.append("Datos SINTÉTICOS: los porcentajes salen de los parámetros del generador, no de una operación real.")
    for ot in d.ots:
        if ot.get("fecha") not in ("hoy", "ayer"):
            continue
        dia_ventana = d.fecha_ventana(ot)
        tz = zona(d.sedes[ot["sede_id"]].get("zona_horaria") or "America/Bogota")
        for h in d.historial.get(ot["id"], []):
            if h["evento"] == "asignar":
                continue
            dia_evento = parse_ts(h["ocurrido_en"]).astimezone(tz).date()
            if dia_evento != dia_ventana:
                avisos.append(f"{ot['codigo']}: el evento '{h['evento']}' es del {dia_evento} y la ventana del {dia_ventana}.")
        if ot["fecha"] == "hoy" and d.historial.get(ot["id"]) and any(
            h["evento"] != "asignar" for h in d.historial[ot["id"]]
        ):
            avisos.append(
                f"{ot['codigo']}: ventana relativa ('hoy') con eventos de fecha fija; si el mock mueve la ventana "
                "al día real y no los eventos, K3 deja de ser comparable."
            )
    sin_fotos = []
    for ot in d.ots:
        if ot["estado"] == "finalizada" and d.tipo(ot).get("requiere_foto"):
            ejec = d.ultima_ejecucion(ot)
            if not (ejec or {}).get("evidencias"):
                sin_fotos.append(ot["codigo"])
    if len(sin_fotos) <= 5:
        avisos += [f"{c}: finalizada sin fotos aunque el tipo de servicio las requiere." for c in sin_fotos]
    else:
        avisos.append(f"{len(sin_fotos)} OTs finalizadas sin fotos aunque el tipo de servicio las requiere "
                      f"(por ejemplo {', '.join(sin_fotos[:3])}).")
    ids = {ot["id"] for ot in d.ots}
    for ot in d.ots:
        origen_id = ot.get("ot_origen_id")
        if not vacio(origen_id) and origen_id not in ids:
            avisos.append(f"{ot['codigo']}: ot_origen_id apunta a una OT que no está en los datos.")
        if not vacio(ot.get("equipo_id")) and ot["equipo_id"] not in d.equipos:
            avisos.append(f"{ot['codigo']}: equipo_id apunta a un equipo que no está en el catálogo.")
    return avisos


# ---------------------------------------------------------------------------
# Salida
# ---------------------------------------------------------------------------
def calcular(seed: dict) -> dict:
    d = Datos(seed)
    return {
        "seed": {"fecha_base": seed["_meta"]["fecha_base"], "ots": len(d.ots), "sintetico": d.sintetico},
        "fecha_referencia_utc": d.referencia.strftime("%Y-%m-%dT%H:%M:%SZ"),
        "K1_expediente_completo": k1_expediente_completo(d),
        "avance_expediente_en_curso": avance_expediente_en_curso(d),
        "K2_ficha_completa_al_asignar": k2_ficha_completa(d),
        "K3_cumplimiento_horario": k3_cumplimiento_horario(d),
        "K4_primera_visita": k4_primera_visita(d),
        "K5_desviacion_duracion": k5_desviacion_duracion(d),
        "K6_antiguedad_abiertas": k6_antiguedad(d),
        "K7_reprogramacion": k7_reprogramacion(d),
        "K8_conformidad": k8_conformidad(d),
        "estado_equipos_B02": estado_equipos(d),
        "advertencias": advertencias(d),
    }


def imprimir(r: dict, detalle_max: int = 12) -> None:
    sintetico = " · DATOS SINTÉTICOS" if r["seed"]["sintetico"] else ""
    print(f"Línea base (fecha_base {r['seed']['fecha_base']}, {r['seed']['ots']} OTs{sintetico})")
    print(f"Fecha de referencia (último momento registrado): {r['fecha_referencia_utc']}\n")

    def limitar(filas):
        if len(filas) > detalle_max:
            return filas[:detalle_max], f"   ... y {len(filas) - detalle_max} más (ver --json)"
        return filas, None

    k1 = r["K1_expediente_completo"]
    print(f"K1 Expediente completo ({k1['universo']})")
    print(f"   variante MVP:      {k1['variante_mvp']}")
    print(f"   variante estricta: {k1['variante_estricta']}")
    incompletas = [x for x in k1["detalle"] if x["faltan_estricta"]] if len(k1["detalle"]) > detalle_max else k1["detalle"]
    filas, resto = limitar(incompletas)
    for x in filas:
        print(f"   - {x['ot']}: falta (MVP) {x['faltan_mvp'] or 'nada'} | falta (estricta) {x['faltan_estricta'] or 'nada'}"
              f" | no aplica {x['no_aplica'] or 'ninguno'}")
    if resto:
        print(resto)

    av = r["avance_expediente_en_curso"]
    print("\nAvance del expediente en OTs en curso (vista del técnico, elementos 7 a 11; propuesta 7, no es un KPI)")
    for x in av["detalle"] or [{"ot": "ninguna", "estado": "-", "avance": "-", "pendientes": [], "no_aplica": []}]:
        print(f"   - {x['ot']} ({x['estado']}): {x['avance']} completos; pendientes {x['pendientes'] or 'ninguno'}"
              f"; no aplica {x['no_aplica'] or 'ninguno'}")

    k2 = r["K2_ficha_completa_al_asignar"]
    print(f"\nK2 Ficha completa al asignar ({k2['universo']}): {k2['resultado']}")
    filas, resto = limitar([x for x in k2["detalle"] if x["faltan"]] if len(k2["detalle"]) > detalle_max else k2["detalle"])
    for x in filas:
        print(f"   - {x['ot']}: falta {x['faltan'] or 'nada'}")
    if resto:
        print(resto)

    k3 = r["K3_cumplimiento_horario"]
    print(f"\nK3 Cumplimiento de horario ({k3['universo']}): {k3['resultado']}")
    filas, resto = limitar(k3["detalle"])
    for x in filas:
        print(f"   - {x['ot']}: ventana {x['ventana_utc']} UTC, inicio {x['inicio_utc']} UTC -> {'dentro' if x['dentro'] else 'fuera'}")
    if resto:
        print(resto)

    k4 = r["K4_primera_visita"]
    print(f"\nK4 Arreglo a la primera visita ({k4['universo']}): {k4['resultado']}")
    print(f"   método: {k4['metodo']}; con la heurística sola: {k4['resultado_heuristica']}")
    filas, resto = limitar(k4["detalle"])
    for x in filas:
        print(f"   - {x['ot']}: primera visita={x['primera_visita']}, ejecuciones={x['ejecuciones']}, "
              f"en observación={x['en_observacion']}")
        print(f"     OTs de seguimiento (B-06): {x['ots_de_seguimiento'] or 'ninguna'}; "
              f"OTs por hallazgo (no cuentan como vuelta): {x['ots_por_hallazgo'] or 'ninguna'}")
        print(f"     otra correctiva del mismo equipo en 30 días -> por fecha de creación: "
              f"{x['otra_correctiva_por_fecha_de_creacion'] or 'ninguna'}; por fecha de ventana: "
              f"{x['otra_correctiva_por_fecha_de_ventana'] or 'ninguna'}")
    if resto:
        print(resto)

    k5 = r["K5_desviacion_duracion"]
    print(f"\nK5 Desviación de duración ({k5['universo']}); excluidas: {k5['excluidas']}")
    for tipo, v in k5["por_tipo"].items():
        print(f"   - {tipo}: n={v['n']}, mediana {v['mediana_pct']} %, p90 {v['p90_pct']} %")
    filas, resto = limitar(k5["detalle"])
    for x in filas:
        print(f"     {x['ot']} (ejecución {x['ejecucion']}): real {x['real_min']} min vs plan {x['plan_min']} min "
              f"-> {x['desviacion_pct']} %")
    if resto:
        print(resto)

    k6 = r["K6_antiguedad_abiertas"]
    print(f"\nK6 Antigüedad de OTs abiertas (fecha: {k6['fuente_fecha']}): {k6['por_tramo']}")
    filas, resto = limitar(k6["detalle"])
    for x in filas:
        print(f"   - {x['ot']} ({x['estado']}): {x['dias']} días -> {x['tramo']}")
    if resto:
        print(resto)

    k7 = r["K7_reprogramacion"]
    print(f"\nK7 Reprogramación ({k7['universo']}): {k7['resultado']}; {k7['reprogramaciones']} reprogramaciones")
    print(f"   por momento: {k7['por_momento'] or 'ninguno'}")
    print(f"   motivos (texto libre): {k7['motivos'] or 'ninguno'}")
    print(f"   motivos por código (B-04): {k7['motivos_codigo']}")

    k8 = r["K8_conformidad"]
    print(f"\nK8 Resultado de la conformidad ({k8['universo']}): {k8['distribucion']}")

    eq = r["estado_equipos_B02"]
    print(f"\nEstado actual de los equipos (P8, B-02): {eq['distribucion'] if eq['disponible'] else eq['nota']}")

    print("\nAdvertencias sobre los datos:")
    for aviso in r["advertencias"] or ["ninguna"]:
        print(f"   - {aviso}")


def main() -> int:
    parser = argparse.ArgumentParser(description="Línea base de KPIs de feat-datos sobre seed.json")
    parser.add_argument("seed", nargs="?", default=str(RUTA_SEED), help="ruta a seed.json")
    parser.add_argument("--json", action="store_true", help="salida en JSON")
    args = parser.parse_args()
    with open(args.seed, encoding="utf-8") as f:
        resultado = calcular(json.load(f))
    if args.json:
        json.dump(resultado, sys.stdout, ensure_ascii=False, indent=2)
        print()
    else:
        imprimir(resultado)
    return 0


if __name__ == "__main__":
    # En Windows, la salida redirigida (a un archivo o a otro programa) usa cp1252 y no puede
    # escribir caracteres como la flecha →. En UTF-8 funciona igual en cualquier sistema.
    for flujo in (sys.stdout, sys.stderr):
        if hasattr(flujo, "reconfigure"):
            flujo.reconfigure(encoding="utf-8")
    sys.exit(main())
