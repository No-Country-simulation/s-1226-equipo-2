#!/usr/bin/env python3
"""Archivos de datos del tablero de indicadores (prototipo de DATOS-13).

Toma un archivo con la forma de contract/seed.json (por defecto los datos de prueba
sintéticos con los campos propuestos) y escribe cuatro JSON `{rows, meta}`:

- ots.json: una fila por OT (tabla de hechos de hechos_ot.py) más los días que
  lleva abierta, contados desde `creado_en` (B-01) y desde el primer evento.
- reprogramaciones.json: una fila por evento `reprogramar`, con el motivo en
  texto libre y, si existe, su código (B-04).
- expediente.json: una fila por OT con el estado de los 11 elementos del
  expediente (completo, pendiente o no aplica) y el avance del técnico.
- equipos.json: una fila por equipo con su estado actual (B-02), si existe.

Cada archivo lleva en `meta` el código que lo generó, leído del disco, para que
quien vea el tablero pueda revisarlo y volver a correrlo.

Uso (desde la raíz del repo, Python 3.9 o superior, sin dependencias):
    python3 docs/datos/scripts/tablero_datos.py
    python3 docs/datos/scripts/tablero_datos.py contract/seed.json --salida /tmp/tablero-demo
"""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

AQUI = Path(__file__).resolve().parent
sys.path.insert(0, str(AQUI))
import hechos_ot  # noqa: E402
import kpis_seed as k  # noqa: E402

RAIZ = AQUI.parents[2]
ENTRADA = RAIZ / "docs" / "datos" / "datos-prueba" / "seed-sintetico-propuestas.json"
SALIDA = RAIZ / "docs" / "datos" / "tablero"
ELEMENTOS = ["cliente", "ubicacion", "equipo", "trabajo", "tecnico", "historial", "checklist", "notas",
             "conformidad", "firma", "fotos"]


def codigo_fuente(*nombres: str) -> list[dict]:
    return [{"label": n, "value": (AQUI / n).read_text(encoding="utf-8"), "type": "code", "lang": "python"}
            for n in nombres]


def filas_ots(seed: dict, d: k.Datos) -> list[dict]:
    filas = hechos_ot.filas(seed)
    por_codigo = {ot["codigo"]: ot for ot in d.ots}
    for f in filas:
        ot = por_codigo[f["codigo"]]
        eventos = d.historial.get(ot["id"], [])
        primer = k.parse_ts(eventos[0]["ocurrido_en"]) if eventos else None
        abierta = ot["estado"] in k.ESTADOS_ABIERTOS
        creado = k.parse_ts(ot["creado_en"]) if ot.get("creado_en") else None
        f["primer_evento_en"] = hechos_ot.iso(primer)
        f["dias_abierta_b01"] = round((d.referencia - creado).total_seconds() / 86400, 1) if abierta and creado else None
        f["dias_abierta_aprox"] = round((d.referencia - primer).total_seconds() / 86400, 1) if abierta and primer else None
        f["referencia_utc"] = d.referencia.strftime("%Y-%m-%dT%H:%M:%SZ")
    return filas


def filas_reprogramaciones(d: k.Datos) -> list[dict]:
    tecnicos = {u["id"]: u["perfil"]["nombre"] for u in d.seed.get("usuarios", [])}
    salida = []
    for ot in d.ots:
        ejecs = d.ejecuciones.get(ot["id"], [])
        for h in d.eventos(ot, "reprogramar"):
            tecnico = None
            if h["estado_anterior"] == "en_ejecucion" and ejecs:
                previas = [e for e in ejecs if e["iniciada_en"] <= h["ocurrido_en"]]
                tecnico = tecnicos.get(previas[-1]["tecnico_id"]) if previas else None
            salida.append({
                "codigo": ot["codigo"], "tipo": d.tipo(ot)["codigo"], "ocurrido_en": h["ocurrido_en"],
                "momento": k.MOMENTO_REPROGRAMACION.get(h["estado_anterior"], h["estado_anterior"]),
                "motivo": (h.get("motivo") or "(sin motivo)").strip(), "motivo_codigo": h.get("motivo_codigo"),
                "tecnico_en_sitio": tecnico,
            })
    return salida


def filas_expediente(seed: dict, d: k.Datos) -> list[dict]:
    hechos = {f["codigo"]: f for f in hechos_ot.filas(seed)}
    salida = []
    for ot in d.ots:
        elementos = k.elementos_expediente(d, ot)
        propios = [e for e in elementos if e["n"] in k.ELEMENTOS_TECNICO and e["estado"] != k.NO_APLICA]
        fila = {
            "codigo": ot["codigo"], "estado": ot["estado"], "tipo": d.tipo(ot)["codigo"],
            "tecnico": hechos[ot["codigo"]]["tecnico"],
            "grupo": ("en curso" if ot["estado"] in k.ESTADOS_EN_CURSO else
                      "finalizada" if ot["estado"] == "finalizada" else "otra"),
            "avance_tecnico": f"{sum(e['estado'] == k.COMPLETO for e in propios)} de {len(propios)}",
            "pendientes": ", ".join(e["elemento"] for e in elementos if e["estado"] == k.PENDIENTE),
            "completo_estricta": all(e["estado"] != k.PENDIENTE for e in elementos),
        }
        for nombre, e in zip(ELEMENTOS, elementos):
            fila[f"el_{nombre}"] = e["estado"]
        salida.append(fila)
    return salida


def filas_equipos(d: k.Datos) -> list[dict]:
    salida = []
    for e in d.equipos.values():
        sede = d.sedes.get(e["sede_id"], {})
        salida.append({
            "nombre": e["nombre"], "numero_serie": e["numero_serie"], "criticidad": e.get("criticidad"),
            "sede": sede.get("nombre"), "cliente": d.clientes.get(sede.get("cliente_id"), {}).get("nombre"),
            "estado_operativo": e.get("estado_operativo") if "estado_operativo" in e else None,
            "ultimo_mantenimiento_at": e.get("ultimo_mantenimiento_at"),
            "tiene_b02": "estado_operativo" in e,
        })
    return salida


def main() -> int:
    parser = argparse.ArgumentParser(description="Archivos de datos del tablero de indicadores")
    parser.add_argument("entrada", nargs="?", default=str(ENTRADA), help="archivo con la forma de seed.json")
    parser.add_argument("--salida", default=str(SALIDA), help="carpeta de salida")
    args = parser.parse_args()
    entrada = Path(args.entrada)
    seed = json.loads(entrada.read_text(encoding="utf-8"))
    d = k.Datos(seed)
    try:
        nombre_entrada = str(entrada.resolve().relative_to(RAIZ))
    except ValueError:
        nombre_entrada = entrada.name
    origen = {"label": "Entrada", "value": f"{nombre_entrada} ({'datos sintéticos' if d.sintetico else 'datos de demo'}"
                                           f", semilla {seed['_meta'].get('semilla', '—')})"}
    salida = Path(args.salida)
    salida.mkdir(parents=True, exist_ok=True)
    archivos = {
        "ots.json": (filas_ots(seed, d), codigo_fuente("tablero_datos.py", "hechos_ot.py", "kpis_seed.py")),
        "reprogramaciones.json": (filas_reprogramaciones(d), codigo_fuente("tablero_datos.py", "kpis_seed.py")),
        "expediente.json": (filas_expediente(seed, d), codigo_fuente("tablero_datos.py", "kpis_seed.py")),
        "equipos.json": (filas_equipos(d), codigo_fuente("tablero_datos.py", "kpis_seed.py")),
    }
    for nombre, (filas, codigo) in archivos.items():
        contenido = {"rows": filas, "meta": codigo + [origen]}
        k.escribir_texto(salida / nombre, json.dumps(contenido, ensure_ascii=False, allow_nan=False) + "\n")
        print(f"{nombre}: {len(filas)} filas")
    return 0


if __name__ == "__main__":
    # En Windows, la salida redirigida (a un archivo o a otro programa) usa cp1252 y no puede
    # escribir caracteres como la flecha →. En UTF-8 funciona igual en cualquier sistema.
    for flujo in (sys.stdout, sys.stderr):
        if hasattr(flujo, "reconfigure"):
            flujo.reconfigure(encoding="utf-8")
    sys.exit(main())
