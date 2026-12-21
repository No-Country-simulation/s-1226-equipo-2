#!/usr/bin/env python3
"""Escenario de demo con una visita fallida (propuesta de la planificadora A, DATOS-15).

Agrega al seed de la demo una OT nueva, OT-2026-0010 (bomba hidráulica del Hotel
Aurora), cuya primera visita fue ayer y falló por falta de repuesto: se
reprogramó con motivo y quedó asignada para hoy. En la demo, el técnico hace la
segunda visita en vivo y el admin la finaliza.

No toca contract/seed.json. Escribe en docs/datos/datos-prueba/:
- escenario-visita-fallida.json: solo los registros nuevos, en los dos momentos
  (antes de la demo y después), para que DATOS-06 los sume al seed si el equipo
  aprueba el escenario.
- seed-demo-visita-fallida-antes.json y -despues.json: el seed completo en cada
  momento, para cargarlo en el mock o calcular los indicadores.

Todo respeta el contrato 0.2.1 (ningún campo propuesto), así que puede entrar al
seed sin cambiar el contrato. Imprime cómo cambian K1, K3, K4, K5 y K7.

Uso (desde la raíz del repo, Python 3.9 o superior, sin dependencias):
    python3 docs/datos/scripts/escenario_visita_fallida.py
"""
from __future__ import annotations

import copy
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import kpis_seed as k  # noqa: E402

RAIZ = Path(__file__).resolve().parents[3]
SEED = RAIZ / "contract" / "seed.json"
SALIDA = RAIZ / "docs" / "datos" / "datos-prueba"

ADMIN, ANDREA = "00000000-0000-0000-0000-000000000501", "00000000-0000-0000-0000-000000000503"
OT_ID = "00000000-0000-0000-0000-000000000610"
EJEC_1, EJEC_2 = "00000000-0000-0000-0000-000000000910", "00000000-0000-0000-0000-000000000911"
CHECKLIST = [
    ("item_1", "Verificar estado general del equipo", "booleano"),
    ("item_2", "Revisar conexiones y cableado", "booleano"),
    ("item_3", "Medir voltaje de operación", "numero"),
    ("item_4", "Probar funcionamiento tras intervención", "booleano"),
    ("item_5", "Limpiar y dejar área de trabajo", "booleano"),
]


def item(i: int, completado: bool, valor=None) -> dict:
    item_id, etiqueta, tipo = CHECKLIST[i]
    if not completado:
        return {"item_id": item_id, "etiqueta": etiqueta, "tipo": tipo, "resultado": None, "valor": None,
                "observacion": None, "completado": False}
    resultado = str(valor) if tipo == "numero" else "si"
    return {"item_id": item_id, "etiqueta": etiqueta, "tipo": tipo, "resultado": resultado,
            "valor": valor if tipo == "numero" else None, "observacion": None, "completado": True}


def evento(evento_: str, anterior: str, nuevo: str, cuando: str, actor: str, motivo: str | None = None) -> dict:
    return {"ot_id": OT_ID, "estado_anterior": anterior, "estado_nuevo": nuevo, "evento": evento_,
            "motivo": motivo, "actor_id": actor, "ocurrido_en": cuando}


def foto(ejecucion: str, n: int, capturada: str, subida: str) -> dict:
    return {"id": f"00000000-0000-0000-0000-00000000c{ejecucion[-2:]}{n}", "ejecucion_id": ejecucion,
            "storage_path": f"evidencias/demo/OT-2026-0010/{ejecucion[-1]}-{n}.jpg", "mime_type": "image/jpeg",
            "ancho": 1600, "alto": 1200, "bytes": 412000, "capturada_en": capturada, "subida_en": subida}


def escenario() -> dict:
    """Registros nuevos. Horas en UTC; Bogotá es UTC-5 (la primera visita fue ayer a las 09:05)."""
    ot = {"id": OT_ID, "codigo": "OT-2026-0010", "cliente_id": "00000000-0000-0000-0000-000000000101",
          "sede_id": "00000000-0000-0000-0000-000000000201", "equipo_id": "00000000-0000-0000-0000-000000000302",
          "tipo_servicio_id": "00000000-0000-0000-0000-000000000401", "prioridad": "alta", "estado": "asignada",
          "descripcion": "Bomba hidráulica pierde presión en los pisos altos. Reportado por recepción.",
          "fecha": "hoy", "hora_inicio": "14:00", "hora_fin": "16:00", "duracion_min": 120}
    asignaciones = [
        {"id": "00000000-0000-0000-0000-000000000810", "ot_id": OT_ID, "tecnico_id": ANDREA, "es_dueno": True, "activa": False},
        {"id": "00000000-0000-0000-0000-000000000811", "ot_id": OT_ID, "tecnico_id": ANDREA, "es_dueno": True, "activa": True},
    ]
    historial = [
        evento("asignar", "pendiente", "asignada", "2026-12-08T16:00:00Z", ADMIN),
        evento("iniciar_viaje", "asignada", "en_camino", "2026-12-09T13:40:00Z", ANDREA),
        evento("iniciar_trabajo", "en_camino", "en_ejecucion", "2026-12-09T14:05:00Z", ANDREA),
        evento("reprogramar", "en_ejecucion", "reprogramada", "2026-12-09T15:00:00Z", ADMIN,
               "Falta repuesto: sello mecánico de la bomba. Se pidió al proveedor."),
        evento("confirmar_agenda", "reprogramada", "asignada", "2026-12-09T21:30:00Z", ADMIN),
    ]
    ejecucion_1 = {
        "id": EJEC_1, "ot_id": OT_ID, "tecnico_id": ANDREA, "numero_ejecucion": 1,
        "iniciada_en": "2026-12-09T14:05:00Z", "cerrada_en": "2026-12-09T15:00:00Z",
        "notas": "Sello mecánico dañado: fuga en el eje. Falta el repuesto; se pidió al proveedor.",
        "observaciones": "La bomba queda fuera de servicio hasta el cambio.",
        "mediciones": [{"nombre": "Presión de descarga", "valor": "3.1", "unidad": "bar"}],
        "checklist": [item(0, True), item(1, True), item(2, True, 221), item(3, False), item(4, False)],
        "evidencias": [foto(EJEC_1, 1, "2026-12-09T14:20:00Z", "2026-12-09T14:21:00Z")],
        "conformidad": None,
    }
    # Lo que pasa en vivo durante la demo: segunda visita, conformidad y cierre del admin.
    despues_historial = [
        evento("iniciar_viaje", "asignada", "en_camino", "2026-12-10T18:40:00Z", ANDREA),
        evento("iniciar_trabajo", "en_camino", "en_ejecucion", "2026-12-10T19:05:00Z", ANDREA),
        evento("completar_trabajo", "en_ejecucion", "pendiente_conformidad", "2026-12-10T20:20:00Z", ANDREA),
        evento("finalizar", "pendiente_conformidad", "finalizada", "2026-12-10T20:35:00Z", ADMIN),
    ]
    ejecucion_2 = {
        "id": EJEC_2, "ot_id": OT_ID, "tecnico_id": ANDREA, "numero_ejecucion": 2,
        "iniciada_en": "2026-12-10T19:05:00Z", "cerrada_en": "2026-12-10T20:20:00Z",
        "notas": "Se cambió el sello mecánico. Presión estable después de 30 minutos de prueba.",
        "observaciones": "Cliente informado del trabajo.",
        "mediciones": [{"nombre": "Presión de descarga", "valor": "6.2", "unidad": "bar"}],
        "checklist": [item(0, True), item(1, True), item(2, True, 220), item(3, True), item(4, True)],
        "evidencias": [foto(EJEC_2, 1, "2026-12-10T19:10:00Z", "2026-12-10T19:11:00Z"),
                       foto(EJEC_2, 2, "2026-12-10T20:10:00Z", "2026-12-10T20:11:00Z")],
        "conformidad": {"id": "00000000-0000-0000-0000-000000000a10", "firmante_nombre": "Lucía Pardo",
                        "firmante_cargo": "Jefa de operaciones", "resultado": "conforme", "comentario": None,
                        "firma_url": "firmas/demo/OT-2026-0010.png", "registrada_en": "2026-12-10T20:15:00Z"},
    }
    return {
        "_meta": {"descripcion": "Escenario de demo: visita fallida por falta de repuesto y segunda visita (OT-2026-0010).",
                  "generado_con": "docs/datos/scripts/escenario_visita_fallida.py", "contrato": "0.2.1"},
        "antes_de_la_demo": {"ordenes_trabajo": [ot], "asignaciones": asignaciones, "historial": historial,
                             "ejecuciones": [ejecucion_1]},
        "durante_la_demo": {"estado_final_ot": "finalizada", "historial": despues_historial, "ejecuciones": [ejecucion_2]},
    }


def aplicar(seed: dict, esc: dict, despues: bool) -> dict:
    nuevo = copy.deepcopy(seed)
    antes = esc["antes_de_la_demo"]
    for coleccion in ("ordenes_trabajo", "asignaciones", "historial", "ejecuciones"):
        nuevo[coleccion] += copy.deepcopy(antes[coleccion])
    if despues:
        nuevo["historial"] += copy.deepcopy(esc["durante_la_demo"]["historial"])
        nuevo["ejecuciones"] += copy.deepcopy(esc["durante_la_demo"]["ejecuciones"])
        next(o for o in nuevo["ordenes_trabajo"] if o["id"] == OT_ID)["estado"] = esc["durante_la_demo"]["estado_final_ot"]
    nuevo["_meta"] = dict(nuevo["_meta"], escenario=esc["_meta"]["descripcion"] + (" Después de la demo." if despues else " Antes de la demo."))
    return nuevo


def main() -> int:
    seed = json.loads(SEED.read_text(encoding="utf-8"))
    esc = escenario()
    SALIDA.mkdir(parents=True, exist_ok=True)
    k.escribir_texto(SALIDA / "escenario-visita-fallida.json", json.dumps(esc, ensure_ascii=False, indent=1) + "\n")
    momentos = {"seed actual": seed, "antes de la demo": aplicar(seed, esc, False), "después de la demo": aplicar(seed, esc, True)}
    k.escribir_texto(SALIDA / "seed-demo-visita-fallida-antes.json",
                     json.dumps(momentos["antes de la demo"], ensure_ascii=False, indent=1) + "\n")
    k.escribir_texto(SALIDA / "seed-demo-visita-fallida-despues.json",
                     json.dumps(momentos["después de la demo"], ensure_ascii=False, indent=1) + "\n")

    print(f"{'Indicador':38} " + " | ".join(f"{m:>22}" for m in momentos))
    resultados = {m: k.calcular(s) for m, s in momentos.items()}
    filas = [
        ("K1 expediente completo (estricta)", lambda r: r["K1_expediente_completo"]["variante_estricta"]),
        ("K1 expediente completo (MVP)", lambda r: r["K1_expediente_completo"]["variante_mvp"]),
        ("K3 inicio dentro de la ventana", lambda r: r["K3_cumplimiento_horario"]["resultado"]),
        ("K4 arreglo a la primera visita", lambda r: r["K4_primera_visita"]["resultado"]),
        ("K5 correctivas (mediana %)", lambda r: str(r["K5_desviacion_duracion"]["por_tipo"].get("CORRECTIVO", {}).get("mediana_pct", "—"))),
        ("K5 visitas interrumpidas excluidas", lambda r: str(r["K5_desviacion_duracion"]["excluidas"]["interrumpidas"])),
        ("K7 OTs reprogramadas", lambda r: r["K7_reprogramacion"]["resultado"]),
        ("K7 por momento", lambda r: ", ".join(f"{m}: {n}" for m, n in r["K7_reprogramacion"]["por_momento"].items()) or "—"),
    ]
    for nombre, f in filas:
        print(f"{nombre:38} " + " | ".join(f"{f(resultados[m])[:22]:>22}" for m in momentos))
    print("\nArchivos en docs/datos/datos-prueba/: escenario-visita-fallida.json, seed-demo-visita-fallida-antes.json, "
          "seed-demo-visita-fallida-despues.json")
    return 0


if __name__ == "__main__":
    # En Windows, la salida redirigida (a un archivo o a otro programa) usa cp1252 y no puede
    # escribir caracteres como la flecha →. En UTF-8 funciona igual en cualquier sistema.
    for flujo in (sys.stdout, sys.stderr):
        if hasattr(flujo, "reconfigure"):
            flujo.reconfigure(encoding="utf-8")
    sys.exit(main())
