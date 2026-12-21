#!/usr/bin/env python3
"""Controles de integridad sobre datos con la forma de contract/seed.json (primer paso de DATOS-07).

Revisa que los datos cuenten una historia posible según el contrato (openapi.yaml 0.2.1):

1. Cada evento del historial es una transición válida de la máquina de estados y
   parte del estado en que dejó la OT el evento anterior.
2. Los eventos que exigen motivo lo tienen (reprogramar, cancelar, rechazo_conformidad, cierre_sin_firma).
3. El estado de la OT coincide con el último evento.
4. Ningún evento ocurre antes de la creación de la OT (si existe `creado_en`, B-01) ni después
   del último momento del conjunto (si existe `_meta.ahora_utc`).
5. Cada ejecución la abre un `iniciar_trabajo` o un `rechazo_conformidad`; no hay más de una abierta;
   una OT en ejecución tiene la suya abierta; ninguna cierra antes de empezar.
6. La conformidad se registra antes de cerrar la ejecución (el técnico la toma en el sitio).
7. Un técnico no tiene dos ventanas vigentes que se pisen (D11) y cada OT tiene a lo sumo un dueño activo.

Sale con código 1 si encuentra problemas, para poder usarlo en CI.

Uso (desde la raíz del repo, Python 3.9 o superior, sin dependencias):
    python3 docs/datos/scripts/controles_integridad.py
    python3 docs/datos/scripts/controles_integridad.py docs/datos/datos-prueba/seed-sintetico.json
"""
from __future__ import annotations

import argparse
import json
import sys
from collections import defaultdict
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

RUTA_SEED = Path(__file__).resolve().parents[3] / "contract" / "seed.json"
TZ = timezone(timedelta(hours=-5))  # America/Bogota

TRANSICIONES = {
    "asignar": ({"pendiente"}, "asignada"),
    "quitar_ultimo_tecnico": ({"asignada"}, "pendiente"),
    "mover_agenda": ({"asignada"}, "asignada"),
    "iniciar_viaje": ({"asignada"}, "en_camino"),
    "reprogramar": ({"asignada", "en_camino", "en_ejecucion"}, "reprogramada"),
    "iniciar_trabajo": ({"en_camino"}, "en_ejecucion"),
    "completar_trabajo": ({"en_ejecucion"}, "pendiente_conformidad"),
    "finalizar": ({"pendiente_conformidad"}, "finalizada"),
    "cierre_sin_firma": ({"pendiente_conformidad"}, "finalizada"),
    "rechazo_conformidad": ({"pendiente_conformidad"}, "en_ejecucion"),
    "confirmar_agenda": ({"reprogramada"}, "asignada"),
    "cancelar": ({"pendiente", "asignada", "en_camino", "en_ejecucion", "pendiente_conformidad", "reprogramada"},
                 "cancelada"),
}
CON_MOTIVO = {"reprogramar", "cancelar", "rechazo_conformidad", "cierre_sin_firma"}


def revisar(d: dict) -> list[str]:
    problemas = []
    ahora = d.get("_meta", {}).get("ahora_utc")
    base = date.fromisoformat(d["_meta"]["fecha_base"])
    por_id = {o["id"]: o for o in d["ordenes_trabajo"]}
    historial = defaultdict(list)
    for h in d["historial"]:
        historial[h["ot_id"]].append(h)

    for ot in d["ordenes_trabajo"]:
        eventos = sorted(historial[ot["id"]], key=lambda h: h["ocurrido_en"])
        estado = "pendiente"
        for h in eventos:
            origen, destino = TRANSICIONES.get(h["evento"], (set(), None))
            if destino is None:
                problemas.append(f"{ot['codigo']}: evento desconocido '{h['evento']}'")
            elif h["estado_anterior"] != estado or h["estado_anterior"] not in origen or h["estado_nuevo"] != destino:
                problemas.append(f"{ot['codigo']}: transición inválida {h['estado_anterior']}→{h['estado_nuevo']} "
                                 f"con '{h['evento']}' (la OT estaba en {estado})")
            if h["evento"] in CON_MOTIVO and not (h.get("motivo") or "").strip():
                problemas.append(f"{ot['codigo']}: '{h['evento']}' sin motivo")
            if ahora and h["ocurrido_en"] > ahora:
                problemas.append(f"{ot['codigo']}: evento '{h['evento']}' después del último momento del conjunto")
            estado = h["estado_nuevo"]
        if estado != ot["estado"]:
            problemas.append(f"{ot['codigo']}: el estado es {ot['estado']} y el último evento deja {estado}")
        if ot.get("creado_en") and eventos and eventos[0]["ocurrido_en"] < ot["creado_en"]:
            problemas.append(f"{ot['codigo']}: hay eventos antes de creado_en")

    ejecuciones = defaultdict(list)
    for e in d["ejecuciones"]:
        ejecuciones[e["ot_id"]].append(e)
    for oid, lista in ejecuciones.items():
        ot = por_id.get(oid)
        if ot is None:
            problemas.append(f"ejecución {lista[0]['id']}: apunta a una OT que no existe")
            continue
        aperturas = sum(1 for h in historial[oid] if h["evento"] in ("iniciar_trabajo", "rechazo_conformidad"))
        if len(lista) != aperturas:
            problemas.append(f"{ot['codigo']}: {len(lista)} ejecuciones y {aperturas} eventos que abren una")
        abiertas = [e for e in lista if not e.get("cerrada_en")]
        if len(abiertas) > 1:
            problemas.append(f"{ot['codigo']}: más de una ejecución abierta")
        if ot["estado"] == "en_ejecucion" and len(abiertas) != 1:
            problemas.append(f"{ot['codigo']}: está en ejecución sin una ejecución abierta")
        for e in lista:
            if e.get("cerrada_en") and e["cerrada_en"] < e["iniciada_en"]:
                problemas.append(f"{ot['codigo']}: la ejecución {e['numero_ejecucion']} cierra antes de empezar")
            conf = e.get("conformidad")
            if conf and e.get("cerrada_en") and conf["registrada_en"] > e["cerrada_en"]:
                problemas.append(f"{ot['codigo']}: la conformidad se registró después de cerrar la ejecución "
                                 f"{e['numero_ejecucion']}")
            for f in e.get("evidencias") or []:
                if ahora and (f.get("capturada_en") or "") > ahora:
                    problemas.append(f"{ot['codigo']}: foto capturada después del último momento del conjunto")

    def ventana(ot):
        if not ot.get("fecha"):
            return None
        dia = {"hoy": base, "ayer": base - timedelta(days=1)}.get(ot["fecha"]) or date.fromisoformat(ot["fecha"])
        ini = datetime.fromisoformat(f"{dia.isoformat()}T{ot['hora_inicio']}").replace(tzinfo=TZ)
        fin = datetime.fromisoformat(f"{dia.isoformat()}T{ot['hora_fin']}").replace(tzinfo=TZ)
        return ini, fin

    por_tecnico, duenos = defaultdict(list), defaultdict(int)
    for a in d["asignaciones"]:
        ot = por_id.get(a["ot_id"])
        if ot is None:
            problemas.append(f"asignación {a['id']}: apunta a una OT que no existe")
            continue
        if a.get("es_dueno") and a.get("activa", True):
            duenos[a["ot_id"]] += 1
            v = ventana(ot)
            if v and ot["estado"] != "cancelada":
                por_tecnico[a["tecnico_id"]].append((v, ot["codigo"]))
    for ventanas in por_tecnico.values():
        ventanas.sort()
        for (v1, c1), (v2, c2) in zip(ventanas, ventanas[1:]):
            if v2[0] < v1[1]:
                problemas.append(f"{c1} y {c2}: el mismo técnico tiene ventanas que se pisan")
    for oid, n in duenos.items():
        if n > 1:
            problemas.append(f"{por_id[oid]['codigo']}: {n} técnicos dueños activos")
    return problemas


def main() -> int:
    parser = argparse.ArgumentParser(description="Controles de integridad sobre datos con la forma de seed.json")
    parser.add_argument("seed", nargs="?", default=str(RUTA_SEED), help="ruta al archivo")
    args = parser.parse_args()
    datos = json.loads(Path(args.seed).read_text(encoding="utf-8"))
    problemas = revisar(datos)
    print(f"{Path(args.seed).name}: {len(datos['ordenes_trabajo'])} OTs, {len(problemas)} problemas")
    for p in problemas:
        print(f"  - {p}")
    return 1 if problemas else 0


if __name__ == "__main__":
    # En Windows, la salida redirigida (a un archivo o a otro programa) usa cp1252 y no puede
    # escribir caracteres como la flecha →. En UTF-8 funciona igual en cualquier sistema.
    for flujo in (sys.stdout, sys.stderr):
        if hasattr(flujo, "reconfigure"):
            flujo.reconfigure(encoding="utf-8")
    sys.exit(main())
