#!/usr/bin/env python3
"""Memoria técnica del equipo: prototipo de la parte de recuperación de un GraphRAG.

Arma un grafo con lo que FieldFlow ya registra (clientes, sedes, equipos, OTs,
visitas, técnicos, mediciones y vínculos entre OTs) y le suma lo que se extrae
del texto libre: síntoma, componente y acción. Sobre ese grafo, `ficha()` junta
todo lo que se sabe de un equipo, que es el contexto que un modelo de lenguaje
recibiría para responder "¿qué le pasó a este equipo?". El paso de generación
con un modelo queda fuera: este prototipo es solo la recuperación.

La extracción es por vocabulario (palabras clave), no con un modelo. Con los
datos sintéticos el vocabulario coincide con el del generador, así que la
cobertura sale alta; con texto real hay que medirla. Por eso el script la informa:
cuántas OTs y visitas quedan sin síntoma o componente reconocido. Es el
argumento de datos para B-05 (falla, causa, componente y acción como catálogo).

Uso (desde la raíz del repo, Python 3.9 o superior, sin dependencias):
    python3 docs/datos/scripts/memoria_tecnica.py                       # resumen y fichas de ejemplo
    python3 docs/datos/scripts/memoria_tecnica.py --equipo SY-CHI-1014  # ficha de un equipo
    python3 docs/datos/scripts/memoria_tecnica.py --pregunta "¿qué le pasó al chiller de la Torre B?"
    python3 docs/datos/scripts/memoria_tecnica.py --exportar-grafo /tmp/grafo.json
"""
from __future__ import annotations

import argparse
import json
import re
import sys
import unicodedata
from collections import Counter, defaultdict
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import kpis_seed as k  # noqa: E402

RAIZ = Path(__file__).resolve().parents[3]
ENTRADA = RAIZ / "docs" / "datos" / "datos-prueba" / "seed-sintetico-propuestas.json"
SALIDA = RAIZ / "docs" / "datos" / "memoria-tecnica"

# Vocabulario de extracción. Con B-05 esto dejaría de adivinarse: vendría elegido de un catálogo.
SINTOMAS = [
    "se detiene entre pisos", "la puerta no cierra", "ruido en la cabina", "nivelación incorrecta",
    "pierde presión", "fuga en la carcasa", "vibración excesiva", "no arranca", "no enciende",
    "baja presión de vapor", "alarma de llama", "fuga de agua", "baja tensión de salida", "humo negro",
    "alarma de temperatura", "no enfría", "alta presión de condensación", "ruido en el compresor",
    "alarma de batería", "se apaga con carga", "no transfiere a red",
]
COMPONENTES = [
    "contactor del motor", "operador de puerta", "guías", "tarjeta de control", "sello mecánico", "empaque",
    "rodamiento", "presostato", "electrodo de ignición", "bomba de alimentación", "sensor de llama",
    "válvula de seguridad", "batería", "regulador de voltaje", "filtro de combustible", "radiador",
    "válvula de expansión", "condensador", "compresor", "banco de baterías", "inversor",
]
ACCIONES = ["cambio", "ajuste", "lubricación", "limpieza", "reprogramación", "revisión"]
ESTADOS = {"pendiente": "pendiente", "asignada": "asignada", "reprogramada": "reprogramada", "en_camino": "en camino",
           "en_ejecucion": "en ejecución", "pendiente_conformidad": "pendiente de conformidad"}
PALABRAS_VACIAS = {
    "que", "le", "la", "el", "los", "las", "de", "del", "al", "a", "en", "un", "una", "y", "o", "con", "por",
    "para", "paso", "pasa", "fue", "es", "se", "su", "sus", "como", "esta", "este", "hay", "tiene", "me",
    "dime", "cual", "cuales", "ultimo", "ultima", "equipo", "historia", "historial",
}


def normalizar(texto: str | None) -> str:
    if not texto:
        return ""
    sin_tildes = unicodedata.normalize("NFD", texto.lower())
    return "".join(c for c in sin_tildes if unicodedata.category(c) != "Mn")


def buscar(texto: str | None, vocabulario: list[str]) -> list[str]:
    """Términos del vocabulario que aparecen en el texto (sin distinguir tildes ni mayúsculas), del más
    largo al más corto y sin solaparse. Devuelve cada término como está escrito en el vocabulario."""
    t = normalizar(texto)
    hallados = []
    for termino in sorted(vocabulario, key=len, reverse=True):
        clave = normalizar(termino)
        if re.search(rf"\b{re.escape(clave)}\b", t) and not any(clave in normalizar(h) for h in hallados):
            hallados.append(termino)
    return hallados


class Grafo:
    """Grafo dirigido con nodos tipados: lo mínimo para mostrar la idea sin dependencias."""

    def __init__(self):
        self.nodos: dict[str, dict] = {}
        self.aristas: list[tuple[str, str, str, dict]] = []
        self.salientes = defaultdict(list)
        self.entrantes = defaultdict(list)

    def nodo(self, nid: str, tipo: str, etiqueta: str, **props) -> str:
        if nid not in self.nodos:
            self.nodos[nid] = {"id": nid, "tipo": tipo, "etiqueta": etiqueta, **props}
        return nid

    def arista(self, origen: str, relacion: str, destino: str, **props) -> None:
        self.aristas.append((origen, relacion, destino, props))
        self.salientes[origen].append((relacion, destino, props))
        self.entrantes[destino].append((relacion, origen, props))

    def vecinos(self, nid: str, relacion: str, sentido: str = "entrantes") -> list[tuple[str, dict]]:
        lista = self.entrantes if sentido == "entrantes" else self.salientes
        return [(otro, props) for rel, otro, props in lista[nid] if rel == relacion]

    def exportar(self) -> dict:
        return {
            "nodos": list(self.nodos.values()),
            "aristas": [{"origen": o, "relacion": r, "destino": d, **p} for o, r, d, p in self.aristas],
        }


def construir(seed: dict) -> tuple[Grafo, k.Datos, dict]:
    d = k.Datos(seed)
    g = Grafo()
    tecnicos = {u["id"]: u["perfil"]["nombre"] for u in seed.get("usuarios", [])}
    cobertura = Counter()

    for c in d.clientes.values():
        g.nodo(f"cliente:{c['id']}", "cliente", c["nombre"])
    for s in d.sedes.values():
        g.nodo(f"sede:{s['id']}", "sede", s["nombre"], ciudad=s.get("ciudad"), direccion=s.get("direccion"))
        g.arista(f"sede:{s['id']}", "pertenece_a", f"cliente:{s['cliente_id']}")
    for e in d.equipos.values():
        g.nodo(f"equipo:{e['id']}", "equipo", e["nombre"], marca=e.get("marca"), modelo=e.get("modelo"),
               serie=e.get("numero_serie"), criticidad=e.get("criticidad"),
               estado_operativo=e.get("estado_operativo"), ultimo_mantenimiento_at=e.get("ultimo_mantenimiento_at"))
        g.arista(f"equipo:{e['id']}", "ubicado_en", f"sede:{e['sede_id']}")

    for ot in d.ots:
        oid = f"ot:{ot['id']}"
        cierre = [h for h in d.historial.get(ot["id"], []) if h["evento"] in k.EVENTOS_CIERRE]
        g.nodo(oid, "ot", ot["codigo"], tipo_servicio=d.tipo(ot)["codigo"], estado=ot["estado"],
               prioridad=ot.get("prioridad"), descripcion=ot.get("descripcion"),
               creada=(d.creacion(ot).strftime("%Y-%m-%d") if d.creacion(ot) else None),
               cerrada=cierre[-1]["ocurrido_en"][:10] if cierre else None, origen=ot.get("origen"))
        if ot.get("equipo_id"):
            g.arista(oid, "sobre", f"equipo:{ot['equipo_id']}")
        if ot.get("ot_origen_id"):
            relacion = "hallazgo_de" if ot.get("origen") == k.ORIGEN_HALLAZGO else "seguimiento_de"
            g.arista(oid, relacion, f"ot:{ot['ot_origen_id']}")
        if d.tipo(ot)["codigo"] == "CORRECTIVO":
            cobertura["correctivas"] += 1
            sintomas = buscar(ot.get("descripcion"), SINTOMAS)
            cobertura["correctivas_con_sintoma"] += bool(sintomas)
            for s in sintomas:
                g.arista(oid, "reporta", g.nodo(f"sintoma:{s}", "sintoma", s))
        for h in d.eventos(ot, "reprogramar"):
            motivo = h.get("motivo_codigo") or normalizar(h.get("motivo")) or "sin motivo"
            g.arista(oid, "reprogramada_por", g.nodo(f"motivo:{motivo}", "motivo", motivo),
                     fecha=h["ocurrido_en"][:10], momento=k.MOMENTO_REPROGRAMACION.get(h["estado_anterior"]))

        for ej in d.ejecuciones.get(ot["id"], []):
            eid = f"ejecucion:{ej['id']}"
            conf = ej.get("conformidad") or {}
            g.nodo(eid, "visita", f"{ot['codigo']} · visita {ej['numero_ejecucion']}",
                   inicio=ej["iniciada_en"], fin=ej.get("cerrada_en"), notas=ej.get("notas"),
                   observaciones=ej.get("observaciones"), conformidad=conf.get("resultado"),
                   comentario=conf.get("comentario"), estado_declarado=ej.get("estado_operativo"))
            g.arista(eid, "de", oid)
            tid = ej.get("tecnico_id")
            g.arista(eid, "hecha_por", g.nodo(f"tecnico:{tid}", "tecnico", tecnicos.get(tid, tid)))
            texto = " ".join(filter(None, [ej.get("notas"), ej.get("observaciones")]))
            completa = bool(ej.get("cerrada_en")) and bool(conf)
            if completa and d.tipo(ot)["codigo"] == "CORRECTIVO":
                cobertura["visitas_correctivas_completas"] += 1
            componentes = buscar(texto, COMPONENTES)
            acciones = buscar(texto, ACCIONES)
            if completa and d.tipo(ot)["codigo"] == "CORRECTIVO":
                cobertura["visitas_con_componente"] += bool(componentes)
            for c in componentes:
                g.arista(eid, "interviene", g.nodo(f"componente:{c}", "componente", c), acciones=acciones)
            for m in ej.get("mediciones") or []:
                try:
                    valor = float(str(m.get("valor")).replace(",", "."))
                except ValueError:
                    cobertura["mediciones_no_numericas"] += 1
                    continue
                g.arista(eid, "mide", g.nodo(f"medicion:{m['nombre']}", "medicion", m["nombre"], unidad=m.get("unidad")),
                         valor=valor, fecha=(ej.get("cerrada_en") or ej["iniciada_en"])[:10])
    return g, d, cobertura


def ficha(g: Grafo, equipo_nid: str) -> dict:
    """Todo lo que el grafo sabe de un equipo: el contexto que recibiría un modelo para responder."""
    eq = g.nodos[equipo_nid]
    sede_id = g.vecinos(equipo_nid, "ubicado_en", "salientes")[0][0]
    cliente_id = g.vecinos(sede_id, "pertenece_a", "salientes")[0][0]
    ots = sorted((g.nodos[o] for o, _ in g.vecinos(equipo_nid, "sobre")), key=lambda n: n.get("creada") or "")
    visitas, sintomas, componentes, tecnicos, motivos, mediciones = [], Counter(), Counter(), Counter(), Counter(), defaultdict(list)
    vinculos = []
    for ot in ots:
        oid = ot["id"]
        sintomas.update(g.nodos[s]["etiqueta"] for s, _ in g.vecinos(oid, "reporta", "salientes"))
        motivos.update(g.nodos[m]["etiqueta"] for m, _ in g.vecinos(oid, "reprogramada_por", "salientes"))
        for rel in ("seguimiento_de", "hallazgo_de"):
            for otra, _ in g.vecinos(oid, rel, "salientes"):
                vinculos.append(f"{ot['etiqueta']} es {rel.replace('_', ' ')} {g.nodos[otra]['etiqueta']}")
        for vid, _ in g.vecinos(oid, "de"):
            v = g.nodos[vid]
            tecnico = g.nodos[g.vecinos(vid, "hecha_por", "salientes")[0][0]]["etiqueta"]
            comps = [(g.nodos[c]["etiqueta"], p.get("acciones", [])) for c, p in g.vecinos(vid, "interviene", "salientes")]
            componentes.update(c for c, _ in comps)
            tecnicos[tecnico] += 1
            for mid, p in g.vecinos(vid, "mide", "salientes"):
                mediciones[f"{g.nodos[mid]['etiqueta']} ({g.nodos[mid].get('unidad') or ''})".replace(" ()", "")].append((p["fecha"], p["valor"]))
            visitas.append({"ot": ot["etiqueta"], "tipo": ot["tipo_servicio"], "fecha": (v["inicio"] or "")[:10],
                            "tecnico": tecnico, "componentes": comps, "notas": v.get("notas"),
                            "conformidad": v.get("conformidad"), "comentario": v.get("comentario"),
                            "estado_declarado": v.get("estado_declarado")})
    abiertas = [o["etiqueta"] + f" ({ESTADOS.get(o['estado'], o['estado'])})" for o in ots if o["estado"] in k.ESTADOS_ABIERTOS]
    visitas.sort(key=lambda v: (v["fecha"], v["ot"]))
    tendencias = {}
    for nombre, serie in mediciones.items():
        serie.sort()
        valores = [v for _, v in serie]
        tendencias[nombre] = {"n": len(valores), "primera": serie[0], "ultima": serie[-1],
                              "min": min(valores), "max": max(valores)}
    return {
        "equipo": eq, "sede": g.nodos[sede_id], "cliente": g.nodos[cliente_id], "ots": ots, "visitas": visitas,
        "sintomas": sintomas, "componentes": componentes, "tecnicos": tecnicos, "motivos": motivos,
        "tendencias": tendencias, "abiertas": abiertas, "vinculos": vinculos,
        "sugerencias": sugerencias(sintomas, componentes, tecnicos, visitas, motivos),
    }


def sugerencias(sintomas, componentes, tecnicos, visitas, motivos) -> list[str]:
    """Reglas simples sobre la memoria; un modelo de lenguaje podría redactarlas mejor, con este mismo contexto."""
    salida = []
    for s, n in sintomas.most_common():
        if n >= 2:
            salida.append(f"La falla «{s}» se repitió {n} veces: conviene buscar la causa de fondo antes de la próxima visita.")
    for c, n in componentes.most_common():
        if n >= 2:
            salida.append(f"Se intervino «{c}» {n} veces: llevar el repuesto y revisar por qué se desgasta.")
    if motivos.get("falta_repuesto"):
        salida.append("Hubo visitas fallidas por falta de repuesto: confirmar el repuesto antes de agendar.")
    if tecnicos:
        nombre, n = tecnicos.most_common(1)[0]
        if n >= 2:
            salida.append(f"{nombre} es quien más conoce este equipo ({n} visitas).")
    ultimas = [v for v in visitas if v.get("comentario")]
    if ultimas:
        salida.append(f"Última observación del cliente: «{ultimas[-1]['comentario']}» ({ultimas[-1]['ot']}).")
    return salida or ["Sin patrones que destacar con los datos disponibles."]


def a_markdown(f: dict) -> str:
    eq, l = f["equipo"], []
    l.append(f"# Memoria técnica: {eq['etiqueta']} · {eq.get('marca') or ''} {eq.get('modelo') or ''} ({eq.get('serie')})\n")
    l.append("> Prototipo con datos SINTÉTICOS (DATOS-08). Generado con `docs/datos/scripts/memoria_tecnica.py`.\n")
    estado = (eq.get("estado_operativo") or "sin dato (B-02)").replace("_", " ")
    ultimo = (eq.get("ultimo_mantenimiento_at") or "sin dato")[:10]
    l.append(f"- **Dónde:** {f['sede']['etiqueta']}, {f['sede'].get('ciudad') or ''} · cliente {f['cliente']['etiqueta']}")
    l.append(f"- **Criticidad:** {eq.get('criticidad')} · **estado actual:** {estado} · **último cierre:** {ultimo}")
    tipos = Counter(o["tipo_servicio"] for o in f["ots"])
    l.append(f"- **OTs:** {len(f['ots'])} ({', '.join(f'{n} {t.lower()}' for t, n in tipos.most_common())}); "
             f"abiertas: {', '.join(f['abiertas']) or 'ninguna'}\n")
    l.append("## Qué revisar antes de la próxima visita\n")
    l += [f"- {s}" for s in f["sugerencias"]]
    l.append("\n## Fallas, componentes y técnicos\n")
    l.append(f"- **Síntomas reportados:** {', '.join(f'{s} ({n})' for s, n in f['sintomas'].most_common()) or 'ninguno reconocido'}")
    l.append(f"- **Componentes intervenidos:** {', '.join(f'{c} ({n})' for c, n in f['componentes'].most_common()) or 'ninguno reconocido'}")
    l.append(f"- **Técnicos que lo atendieron:** {', '.join(f'{t} ({n})' for t, n in f['tecnicos'].most_common()) or 'ninguno'}")
    if f["motivos"]:
        l.append(f"- **Motivos de reprogramación:** {', '.join(f'{m.replace(chr(95), chr(32))} ({n})' for m, n in f['motivos'].most_common())}")
    if f["vinculos"]:
        l.append(f"- **OTs vinculadas (B-06):** {'; '.join(f['vinculos'])}")
    if f["tendencias"]:
        l.append("\n## Mediciones\n")
        l.append("| Medición | Lecturas | Primera | Última | Mín. | Máx. |")
        l.append("|---|---|---|---|---|---|")
        for nombre, t in f["tendencias"].items():
            l.append(f"| {nombre} | {t['n']} | {t['primera'][1]:g} ({t['primera'][0]}) | {t['ultima'][1]:g} ({t['ultima'][0]}) "
                     f"| {t['min']:g} | {t['max']:g} |")
    l.append("\n## Línea de tiempo de visitas\n")
    l.append("| Fecha | OT | Tipo | Técnico | Componente y acción | Conformidad |")
    l.append("|---|---|---|---|---|---|")
    for v in f["visitas"]:
        comps = "; ".join(f"{c} ({', '.join(a) or 'sin acción'})" for c, a in v["componentes"]) or "—"
        conf = (v["conformidad"] or "en curso o interrumpida").replace("_", " ")
        l.append(f"| {v['fecha']} | {v['ot']} | {v['tipo'].lower()} | {v['tecnico']} | {comps} | {conf} |")
    return "\n".join(l) + "\n"


def buscar_equipo(g: Grafo, pregunta: str) -> list[tuple[int, str]]:
    """Recuperación por palabras: puntúa cada equipo por las palabras de la pregunta que aparecen en su ficha."""
    fichas = [p for p in re.findall(r"[a-z0-9-]+", normalizar(pregunta)) if p not in PALABRAS_VACIAS]
    palabras = {p for p in fichas if len(p) > 2}
    pares = {f"{a} {b}" for a, b in zip(fichas, fichas[1:])}  # "torre b" distingue la Torre B de la Torre A
    puntajes = []
    for nid, n in g.nodos.items():
        if n["tipo"] != "equipo":
            continue
        sede_id = g.vecinos(nid, "ubicado_en", "salientes")[0][0]
        cliente_id = g.vecinos(sede_id, "pertenece_a", "salientes")[0][0]
        texto = normalizar(" ".join(filter(None, [n["etiqueta"], n.get("marca"), n.get("modelo"), n.get("serie"),
                                                  g.nodos[sede_id]["etiqueta"], g.nodos[cliente_id]["etiqueta"]])))
        puntos = sum(1 for p in palabras if re.search(rf"\b{re.escape(p)}\b", texto))
        puntos += sum(2 for p in pares if re.search(rf"\b{re.escape(p)}\b", texto))
        if puntos:
            puntajes.append((puntos, nid))
    return sorted(puntajes, key=lambda x: (-x[0], g.nodos[x[1]]["etiqueta"]))


def resumen(g: Grafo, cobertura: Counter) -> str:
    tipos = Counter(n["tipo"] for n in g.nodos.values())
    rel = Counter(r for _, r, _, _ in g.aristas)
    pct = lambda a, b: f"{a}/{b} = {100 * a / b:.1f} %" if b else "sin datos"
    return "\n".join([
        f"Grafo: {len(g.nodos)} nodos y {len(g.aristas)} aristas.",
        "  nodos por tipo: " + ", ".join(f"{t} {n}" for t, n in tipos.most_common()),
        "  aristas por relación: " + ", ".join(f"{r} {n}" for r, n in rel.most_common()),
        "Cobertura de la extracción desde texto libre:",
        f"  correctivas con síntoma reconocido: {pct(cobertura['correctivas_con_sintoma'], cobertura['correctivas'])}",
        f"  visitas correctivas completas con componente reconocido: "
        f"{pct(cobertura['visitas_con_componente'], cobertura['visitas_correctivas_completas'])}",
        f"  mediciones descartadas por valor no numérico: {cobertura['mediciones_no_numericas']}",
    ])


def main() -> int:
    parser = argparse.ArgumentParser(description="Memoria técnica del equipo (prototipo de recuperación tipo GraphRAG)")
    parser.add_argument("entrada", nargs="?", default=str(ENTRADA), help="archivo con la forma de seed.json")
    parser.add_argument("--equipo", help="número de serie del equipo")
    parser.add_argument("--pregunta", help="pregunta en lenguaje natural sobre un equipo")
    parser.add_argument("--fichas", type=int, default=0, help="escribe las fichas de los N equipos con más visitas")
    parser.add_argument("--salida", default=str(SALIDA), help="carpeta para las fichas")
    parser.add_argument("--exportar-grafo", help="ruta de un JSON con nodos y aristas")
    args = parser.parse_args()
    g, _, cobertura = construir(json.loads(Path(args.entrada).read_text(encoding="utf-8")))

    if args.exportar_grafo:
        k.escribir_texto(Path(args.exportar_grafo), json.dumps(g.exportar(), ensure_ascii=False, indent=1))
        print(f"grafo -> {args.exportar_grafo}")
    if args.equipo:
        nid = next((n for n, v in g.nodos.items() if v["tipo"] == "equipo" and v.get("serie") == args.equipo), None)
        if not nid:
            print(f"No hay un equipo con serie {args.equipo}.")
            return 1
        print(a_markdown(ficha(g, nid)))
        return 0
    if args.pregunta:
        candidatos = buscar_equipo(g, args.pregunta)
        if not candidatos:
            print("No encontré un equipo que coincida con la pregunta. Prueba con el nombre del equipo, la sede o el cliente.")
            return 1
        mejor = candidatos[0][0]
        empatados = [nid for p, nid in candidatos if p == mejor]
        if len(empatados) > 1:
            print("La pregunta coincide con varios equipos; elige uno por su serie:")
            for nid in empatados:
                n = g.nodos[nid]
                print(f"  - {n['etiqueta']} · {n.get('serie')}")
            return 0
        print(a_markdown(ficha(g, empatados[0])))
        return 0

    print(resumen(g, cobertura))
    if args.fichas:
        salida = Path(args.salida)
        salida.mkdir(parents=True, exist_ok=True)
        equipos = [n for n, v in g.nodos.items() if v["tipo"] == "equipo"]
        visitas = lambda nid: sum(len(g.vecinos(o, "de")) for o, _ in g.vecinos(nid, "sobre"))
        elegidos = sorted(equipos, key=lambda nid: (-visitas(nid), g.nodos[nid].get("serie") or ""))[:args.fichas]
        for nid in elegidos:
            ruta = salida / f"ficha-{g.nodos[nid]['serie']}.md"
            k.escribir_texto(ruta, a_markdown(ficha(g, nid)))
            print(f"ficha -> {ruta.relative_to(RAIZ) if ruta.is_relative_to(RAIZ) else ruta}")
    return 0


if __name__ == "__main__":
    # En Windows, la salida redirigida (a un archivo o a otro programa) usa cp1252 y no puede
    # escribir caracteres como la flecha →. En UTF-8 funciona igual en cualquier sistema.
    for flujo in (sys.stdout, sys.stderr):
        if hasattr(flujo, "reconfigure"):
            flujo.reconfigure(encoding="utf-8")
    sys.exit(main())
