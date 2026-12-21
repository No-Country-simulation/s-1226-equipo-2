#!/usr/bin/env python3
"""Tabla de hechos de la OT (DATOS-10): una fila por OT con sus fechas y tiempos.

Es una "foto acumulativa" (accumulating snapshot, en el lenguaje de Kimball): cada
OT tiene una sola fila que se completa a medida que avanza (creación, asignación,
viaje, inicio, fin del trabajo, cierre), con los tiempos entre etapas y las marcas
de cada indicador de docs/datos/metricas.md. Usa las mismas reglas que
kpis_seed.py, así que las cifras coinciden.

Lee cualquier archivo con la forma de contract/seed.json (el seed de la demo o los
datos de prueba de docs/datos/datos-prueba/). Con el backend Java, la misma tabla
se puede construir con una vista SQL sobre el historial.

Uso (desde la raíz del repo, Python 3.9 o superior, sin dependencias):
    python3 docs/datos/scripts/hechos_ot.py docs/datos/datos-prueba/seed-sintetico.json --csv hechos.csv
    python3 docs/datos/scripts/hechos_ot.py --json
"""
from __future__ import annotations

import argparse
import csv
import json
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import kpis_seed as k  # noqa: E402  (mismas reglas que la línea base)

NOTAS_GENERICAS = re.compile(r"^\s*(ok|todo ok|todo bien|sin novedad(es)?|listo|trabajo realizado)\s*\.?\s*$", re.I)
NUMERO = re.compile(r"^-?\d+([.,]\d+)?$")

COLUMNAS = [
    "codigo", "estado", "tipo", "prioridad", "criticidad_equipo", "cliente", "sede", "ciudad", "equipo",
    "numero_serie", "tecnico", "origen", "ot_origen", "creado_en", "creado_fuente", "asignada_en",
    "ventana_inicio", "ventana_fin", "inicio_ventana_vigente", "completada_en", "cerrada_en", "cancelada_en",
    "n_ejecuciones", "n_reprogramaciones", "visita_fallida", "rechazo_conformidad",
    "min_espera_asignacion", "min_asignacion_a_inicio", "min_viaje", "min_trabajo", "min_revision_admin",
    "horas_ciclo", "k1_mvp", "k1_estricta", "expediente_pendientes", "k3_dentro", "k3_minutos_vs_ventana",
    "k4_primera_visita", "k4_primera_visita_heuristica", "k5_desviacion_pct", "conformidad", "motivo_ultima_reprogramacion",
    "motivo_codigo_ultima_reprogramacion", "estado_equipo_declarado", "nota_generica", "medicion_no_numerica",
    "respuesta_booleana_no_estandar",
]


def minutos_entre(a, b):
    return None if a is None or b is None else round((b - a).total_seconds() / 60)


def iso(dt):
    return None if dt is None else dt.strftime("%Y-%m-%dT%H:%M:%SZ")


def primero(eventos, nombre):
    for h in eventos:
        if h["evento"] == nombre:
            return k.parse_ts(h["ocurrido_en"])
    return None


def ultimo(eventos, nombres):
    marcas = [k.parse_ts(h["ocurrido_en"]) for h in eventos if h["evento"] in nombres]
    return max(marcas) if marcas else None


def filas(seed: dict) -> list[dict]:
    d = k.Datos(seed)
    k1 = {x["ot"]: x for x in k.k1_expediente_completo(d)["detalle"]}
    k3 = {x["ot"]: x for x in k.k3_cumplimiento_horario(d)["detalle"]}
    k4 = {x["ot"]: x for x in k.k4_primera_visita(d)["detalle"]}
    k5 = {}
    for x in k.k5_desviacion_duracion(d)["detalle"]:
        k5[x["ot"]] = x  # queda la última visita completa de la OT
    codigos = {ot["id"]: ot["codigo"] for ot in d.ots}
    tecnicos = {u["id"]: u["perfil"]["nombre"] for u in seed.get("usuarios", [])}

    salida = []
    for ot in d.ots:
        eventos = d.historial.get(ot["id"], [])
        equipo = d.equipo(ot) or {}
        sede = d.sedes[ot["sede_id"]]
        tipo = d.tipo(ot)
        creado = d.creacion(ot)
        asignada = primero(eventos, "asignar")
        inicio_vigente = k.inicio_en_ventana_vigente(d, ot)
        primer_inicio = primero(eventos, "iniciar_trabajo")
        completada = ultimo(eventos, {"completar_trabajo"})
        cerrada = ultimo(eventos, k.EVENTOS_CIERRE)
        cancelada = primero(eventos, "cancelar")
        reprogramaciones = [h for h in eventos if h["evento"] == "reprogramar"]
        # Viaje de la visita vigente: último iniciar_viaje antes del inicio vigente.
        viajes = [k.parse_ts(h["ocurrido_en"]) for h in eventos if h["evento"] == "iniciar_viaje"]
        viaje_vigente = max((v for v in viajes if inicio_vigente and v <= inicio_vigente), default=None)
        v = d.ventana(ot)
        ejecs = d.ejecuciones.get(ot["id"], [])
        ultima = ejecs[-1] if ejecs else {}
        conf = (ultima or {}).get("conformidad")
        notas = [e.get("notas") for e in ejecs if e.get("notas")]
        mediciones = [m for e in ejecs for m in (e.get("mediciones") or [])]
        booleanas = [c for e in ejecs for c in (e.get("checklist") or []) if c.get("tipo") == "booleano" and c.get("resultado")]
        duenos = d.duenos(ot)
        if duenos:
            tecnico = tecnicos.get(duenos[0]["tecnico_id"], duenos[0]["tecnico_id"])
        elif ejecs:
            tecnico = tecnicos.get(ejecs[-1]["tecnico_id"], ejecs[-1]["tecnico_id"])
        else:
            tecnico = None
        x1, x3, x4, x5 = k1.get(ot["codigo"]), k3.get(ot["codigo"]), k4.get(ot["codigo"]), k5.get(ot["codigo"])
        cierre_ciclo = cerrada or cancelada
        salida.append({
            "codigo": ot["codigo"], "estado": ot["estado"], "tipo": tipo["codigo"], "prioridad": ot.get("prioridad"),
            "criticidad_equipo": equipo.get("criticidad"), "cliente": d.clientes[ot["cliente_id"]]["nombre"],
            "sede": sede["nombre"], "ciudad": sede.get("ciudad"), "equipo": equipo.get("nombre"),
            "numero_serie": equipo.get("numero_serie"), "tecnico": tecnico,
            "origen": ot.get("origen"), "ot_origen": codigos.get(ot.get("ot_origen_id")),
            "creado_en": iso(creado), "creado_fuente": "creado_en (B-01)" if ot.get("creado_en") else "primer evento",
            "asignada_en": iso(asignada), "ventana_inicio": iso(v[0]) if v else None, "ventana_fin": iso(v[1]) if v else None,
            "inicio_ventana_vigente": iso(inicio_vigente), "completada_en": iso(completada), "cerrada_en": iso(cerrada),
            "cancelada_en": iso(cancelada), "n_ejecuciones": len(ejecs), "n_reprogramaciones": len(reprogramaciones),
            "visita_fallida": any(h["estado_anterior"] == "en_ejecucion" for h in reprogramaciones),
            "rechazo_conformidad": bool(d.eventos(ot, "rechazo_conformidad")),
            "min_espera_asignacion": minutos_entre(creado, asignada) if ot.get("creado_en") else None,
            "min_asignacion_a_inicio": minutos_entre(asignada, primer_inicio),
            "min_viaje": minutos_entre(viaje_vigente, inicio_vigente),
            "min_trabajo": x5["real_min"] if x5 else None,
            "min_revision_admin": minutos_entre(completada, cerrada),
            "horas_ciclo": round(minutos_entre(creado, cierre_ciclo) / 60, 1) if creado and cierre_ciclo else None,
            "k1_mvp": (not x1["faltan_mvp"]) if x1 else None,
            "k1_estricta": (not x1["faltan_estricta"]) if x1 else None,
            "expediente_pendientes": ", ".join(e["elemento"] for e in k.elementos_expediente(d, ot) if e["estado"] == k.PENDIENTE),
            "k3_dentro": x3["dentro"] if x3 else None,
            "k3_minutos_vs_ventana": x3["minutos_desde_inicio_ventana"] if x3 else None,
            "k4_primera_visita": x4["primera_visita"] if x4 else None,
            "k4_primera_visita_heuristica": x4["primera_visita_por_heuristica"] if x4 else None,
            "k5_desviacion_pct": x5["desviacion_pct"] if x5 else None,
            "conformidad": conf["resultado"] if conf else None,
            "motivo_ultima_reprogramacion": reprogramaciones[-1]["motivo"] if reprogramaciones else None,
            "motivo_codigo_ultima_reprogramacion": reprogramaciones[-1].get("motivo_codigo") if reprogramaciones else None,
            "estado_equipo_declarado": next((e.get("estado_operativo") for e in reversed(ejecs) if e.get("estado_operativo")), None),
            "nota_generica": any(NOTAS_GENERICAS.match(n) for n in notas),
            "medicion_no_numerica": any(not NUMERO.match(str(m.get("valor", "")).strip()) for m in mediciones),
            "respuesta_booleana_no_estandar": any(c["resultado"] not in ("si", "no", "na") for c in booleanas),
        })
    return salida


def main() -> int:
    parser = argparse.ArgumentParser(description="Tabla de hechos de la OT (una fila por OT)")
    parser.add_argument("seed", nargs="?", default=str(k.RUTA_SEED), help="archivo con la forma de seed.json")
    parser.add_argument("--csv", help="ruta del CSV de salida")
    parser.add_argument("--json", action="store_true", help="imprimir en JSON")
    args = parser.parse_args()
    with open(args.seed, encoding="utf-8") as fh:
        datos = filas(json.load(fh))
    if args.csv:
        with open(args.csv, "w", newline="", encoding="utf-8") as fh:
            escritor = csv.DictWriter(fh, fieldnames=COLUMNAS)
            escritor.writeheader()
            escritor.writerows(datos)
        print(f"{len(datos)} filas -> {args.csv}")
    if args.json or not args.csv:
        json.dump(datos, sys.stdout, ensure_ascii=False, indent=1)
        print()
    return 0


if __name__ == "__main__":
    # En Windows, la salida redirigida (a un archivo o a otro programa) usa cp1252 y no puede
    # escribir caracteres como la flecha →. En UTF-8 funciona igual en cualquier sistema.
    for flujo in (sys.stdout, sys.stderr):
        if hasattr(flujo, "reconfigure"):
            flujo.reconfigure(encoding="utf-8")
    sys.exit(main())
