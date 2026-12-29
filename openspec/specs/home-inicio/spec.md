# home-inicio Specification

## Purpose

Proveer en la ruta raíz `/` una pantalla pública de bienvenida operativa y minimalista para FieldFlow que presente la identidad del sistema, resuma el flujo operativo en tres etapas y dirija al usuario hacia el inicio de sesión según su rol.

## Requirements

### Requirement: Identidad y bienvenida operativa en la ruta raíz
La ruta raíz `/` SHALL renderizar una página pública de bienvenida operativa con la marca `FieldFlow`, un encabezado breve sobre la gestión de órdenes de trabajo en campo y una descripción concisa de la aplicación, reemplazando el listado provisorio de changes de desarrollo.

#### Scenario: Visita a la página de inicio
- **WHEN** un usuario accede a `/`
- **THEN** el sistema muestra el bloque superior con la identidad `FieldFlow`, el título operativo y la descripción breve de uso sin contenido de landing comercial ni listado de changes internos

### Requirement: Accesos de inicio de sesión por rol
La página de inicio `/` SHALL incluir un llamado a la acción principal con el texto "Iniciar sesión" que navegue a `/login`, acompañado de un enlace secundario con el texto "Soy administrador" que navegue a `/admin/login`.

#### Scenario: Acceso principal a login de técnico
- **WHEN** el usuario activa el botón o enlace principal "Iniciar sesión" en `/`
- **THEN** la aplicación navega a `/login`

#### Scenario: Acceso secundario a login de administrador
- **WHEN** el usuario activa el enlace secundario "Soy administrador" en `/`
- **THEN** la aplicación navega a `/admin/login`

### Requirement: Resumen compacto del flujo operativo en tres etapas
La página de inicio `/` SHALL mostrar la sección de flujo operativo con exactamente tres tarjetas compactas numeradas que describan las etapas "Asignación" (`01`), "Ejecución en campo" (`02`) y "Conformidad" (`03`).

#### Scenario: Visualización de las tres etapas del flujo
- **WHEN** la página `/` se renderiza en viewport móvil o desktop
- **THEN** se muestran las tarjetas `01` Asignación, `02` Ejecución en campo y `03` Conformidad con su título y descripción operativa breve

### Requirement: Pie discreto de entorno demo
La página de inicio `/` SHALL presentar un pie discreto en tipografía monoespaciada que identifique el entorno demo, la referencia a `API_MODE=mock` y `seed.json`, y la versión de la PWA.

#### Scenario: Visualización del pie de entorno demo
- **WHEN** el usuario visualiza la parte inferior de `/`
- **THEN** el sistema muestra el indicador de `ENTORNO DEMO`, la nota `API_MODE=mock` / `seed.json` y la versión de la aplicación de forma discreta

### Requirement: Diseño adaptable mobile-first y desktop
La página de inicio `/` SHALL adaptar su disposición de forma mobile-first desde una columna apilada en móviles hasta una grilla de tres columnas para las tarjetas de flujo en desktop, sin desbordamiento horizontal ni dependencia de datos remotos.

#### Scenario: Disposición en viewport móvil
- **WHEN** `/` se visualiza en un viewport móvil estrecho (390 px)
- **THEN** el CTA principal ocupa el ancho disponible y las tres tarjetas de flujo se apilan verticalmente sin scroll horizontal

#### Scenario: Disposición en viewport desktop
- **WHEN** `/` se visualiza en un viewport desktop amplio (1440 px)
- **THEN** el contenido principal se centra en un contenedor acotado con el CTA principal junto al enlace secundario y las tres tarjetas de flujo dispuestas en una fila de tres columnas
