# Wireframes MVP (ASCII) — referencia para `fieldflow.pen`

> Fuente de verdad visual final: `design/fieldflow.pen` (Pen.dev). Este archivo es una guía rápida para construirlo.

## Tokens sugeridos
- Fondo: `#F7F8FA` | Superficie: `#FFFFFF`
- Texto: `#111827` | Texto secundario: `#4B5563`
- Primario: `#1D4ED8` | Éxito: `#16A34A` | Advertencia: `#F59E0B` | Error: `#DC2626`
- Borde: `#E5E7EB` | Muted: `#EEF2F7`
- Sync: local `#6B7280`, pendiente `#F59E0B`, sincronizando `#2563EB`, sincronizado `#16A34A`, error `#DC2626`

---

## Técnico (mobile ~390×844)

### T1. Login
```text
┌──────────────────────────────┐
│  [Logo/FieldFlow]            │
│                              │
│  Iniciar sesión              │
│                              │
│  Email                       │
│  [________________________]  │
│                              │
│  Contraseña                  │
│  [________________________]  │
│                              │
│  [ Iniciar sesión (primary) ]│
│                              │
│  (error inline rojo si falla)│
│  Sesión segura por cookie    │
└──────────────────────────────┘
```

### T2. Mis OTs
```text
┌──────────────────────────────┐
│ Mis OTs          [Sync ●]    │
├──────────────────────────────┤
│ Filtros: [Hoy v] [Estado v]  │
├──────────────────────────────┤
│ ┌──────────────────────────┐ │
│ │ OT-2026-0001  [ALTA]     │ │
│ │ Cliente · Sede (ciudad)  │ │
│ │ 10:00–12:00  •  Asignada │ │
│ │ Sync: pendiente 🟠       │ │
│ └──────────────────────────┘ │
│ Empty: “No tienes OTs…”      │
└──────────────────────────────┘
```

### T3. Detalle de OT
```text
┌──────────────────────────────┐
│ ← Detalle OT        Sync ●   │
├──────────────────────────────┤
│ Estado / Prioridad / Código  │
│ Cliente, Sede (dir+ref)      │
│ Equipo, Tipo, Ventana        │
│ Asignados                    │
│ [ Historial del equipo ]     │
│ Acciones según estado        │
│ Banner 409 + [Refrescar]     │
└──────────────────────────────┘
```

### T4. Ejecución
```text
┌──────────────────────────────┐
│ ← Ejecución         Sync ●   │
├──────────────────────────────┤
│ Checklist (snapshot)         │
│ Notas/obs * + mediciones     │
│ Fotos (recomendadas) + estado│
│ “Guardado local”             │
│ [ Completar trabajo ]        │
└──────────────────────────────┘
```
Puertas: checklist 100% (N/A con justificación) + ≥1 nota/obs. Fotos no bloquean.

### T5. Conformidad
```text
┌──────────────────────────────┐
│ ← Conformidad       Sync ●   │
├──────────────────────────────┤
│ Resumen OT                   │
│ Nombre*, Cargo*, Comentario  │
│ Resultado* (radio)           │
│ Firma (canvas) + Limpiar     │
│ [ Registrar conformidad ]    │
│ Nota: no cambia estado       │
└──────────────────────────────┘
```

### T6. Sync / panel
```text
┌──────────────────────────────┐
│ ← Sincronización             │
├──────────────────────────────┤
│ Pendientes + Reintentar      │
│ Errores destacados           │
│ Advertencia salir con pend.  │
└──────────────────────────────┘
```

---

## Admin (desktop ~1440×900)

### A1. Login
```text
┌────────────────────────────────────────┐
│ FieldFlow Admin                        │
│        [ Card: email/pass/login ]      │
└────────────────────────────────────────┘
```

### A2. OTs (gestión mínima)
```text
┌────────────────────────────────────────┐
│ Topbar                                 │
├────────────────────────────────────────┤
│ OTs + [Crear OT]                       │
│ Filtros                                │
│ Tabla + modal crear + asignar+solape   │
└────────────────────────────────────────┘
```

### A3. Detalle admin
```text
┌────────────────────────────────────────┐
│ Header OT + estado                     │
├──────────────────────┬─────────────────┤
│ Datos                │ Historial       │
├──────────────────────┴─────────────────┤
│ Evidencia (checklist/fotos/notas)      │
├────────────────────────────────────────┤
│ Conformidad/Firma                      │
├────────────────────────────────────────┤
│ Acciones + modales motivo + 409        │
└────────────────────────────────────────┘
```

## Flujos clave (anotar en Pen.dev)
- Offline: cache → captura local → outbox (Idempotency-Key) → sync → estados; error → reintento.
- 409 `estado_esperado`: banner + Refrescar; no perder local no enviado sin confirmación.
- Salir con pendientes críticos: advertencia modal.
- `completar_trabajo`: habilitar solo con checklist 100% (N/A justificado) + ≥1 nota; fotos opcionales.
- Conformidad: guarda dato; OT sigue `pendiente_conformidad` hasta acción admin.