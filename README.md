# Caso de Estudio #2 — Administración de Naves Espaciales

Aplicación web en **PHP 8.1+** con arquitectura **MVC**, base de datos **MySQL/MariaDB** y
**JavaScript moderno** (`fetch`, `async/await`, `addEventListener`) para el curso
*Ambiente Web Cliente Servidor*.

Sin librerías externas: todo el JavaScript y CSS es propio, y el JavaScript está siempre en
archivos externos (`public/js/`).

---

## 1. Requisitos

- PHP **8.1 o superior** con las extensiones `pdo_mysql` y `mbstring`.
- MySQL 8 o MariaDB 10.4+.
- Apache (XAMPP / WAMP / Laragon) o el servidor embebido de PHP.

## 2. Instalación

1. **Crear la base de datos.** Importe el script (desde consola, Workbench o phpMyAdmin):

   ```bash
   mysql -u root -p < database/CasoEstudioNaves.sql
   ```

   > ⚠️ El script empieza con `DROP DATABASE IF EXISTS CasoEstudioNaves`, por lo que **reinicia
   > la base de datos** cada vez que se ejecuta. Si ya existe una base con ese nombre, se pierden
   > sus datos.

   El script crea: la base `CasoEstudioNaves`, las tablas `NavesSistema`, `Usuarios` y
   `BitacoraMisiones`, los 3 registros iniciales, un trigger de auditoría y los procedimientos
   almacenados.

2. **Configurar credenciales** en `config/config.php` (`DB_HOST`, `DB_PORT`, `DB_NAME`,
   `DB_USER`, `DB_PASS`). También se pueden definir con variables de entorno del mismo nombre,
   que tienen prioridad sobre los valores del archivo.

3. **Levantar la aplicación.**

   - Servidor embebido de PHP:

     ```bash
     php -S localhost:8000 -t public
     ```

     Abrir <http://localhost:8000>.

   - Con Apache: apuntar el *DocumentRoot* a `public/` o abrir
     `http://localhost/CasoEstudioNavesMVC/public/`.

4. **Credenciales de acceso**

   | Usuario | Contraseña |
   |---------|------------|
   | `admin` | `admin123` |

   La contraseña se guarda con `password_hash` (bcrypt) y se verifica con `password_verify`.

---

## 3. Estructura del proyecto

```
CasoEstudioNavesMVC/
├── app/
│   ├── core/
│   │   ├── Controller.php          # Controlador base: vistas, JSON, auth de sesión, CSRF
│   │   └── Database.php            # Conexión PDO (Singleton)
│   ├── controllers/
│   │   ├── LoginController.php     # Login / logout
│   │   ├── DashboardController.php # Dashboard
│   │   └── NavesController.php     # Vistas del módulo + endpoints JSON
│   ├── models/
│   │   ├── LoginModel.php          # Validación de credenciales
│   │   └── NavesModel.php          # Acceso a datos (usa procedimientos almacenados)
│   └── views/
│       ├── layouts/ (header.php, footer.php)
│       ├── login.php
│       ├── dashboard.php
│       └── naves/
│           ├── consulta.php        # Módulo 1
│           ├── mision.php          # Módulo 2
│           └── simulador.php       # Extra
├── config/config.php               # Configuración y helpers (url, asset, e)
├── database/CasoEstudioNaves.sql   # Script completo de la BD
└── public/                         # DocumentRoot
    ├── index.php                   # Front controller / enrutador
    ├── css/style.css
    └── js/
        ├── consulta.js             # Módulo 1
        ├── mision.js               # Módulo 2
        ├── dashboard.js            # Extra: radar y telemetría
        ├── simulador.js            # Extra: simulador táctico
        └── palette.js              # Extra: paleta de comandos
```

---

## 4. Requisitos del enunciado (lo obligatorio)

### Base de datos
- Base `CasoEstudioNaves` y tabla `NavesSistema` con los campos, tipos y restricciones
  exigidos (`IDNAVE` PK/AI, `NOMBRENAVE`, `MODELO`, `CAPACIDAD`, `ESTADO`, `PILOTOASIGNADO`,
  `DESTINO`, `FECHASALIDA`).
- Datos iniciales: *Nebula X1* (Disponible), *Titan Z4* (Mantenimiento), *Orion V2* (Disponible).

### Capa MVC
- `NavesController` y `NavesModel`.
- Dos vistas nuevas: **Consulta de naves** y **Asignación de misión**.
- Ambas están integradas en el menú del layout (`header.php`).

### Módulo 1 — Consulta de naves (`naves/consulta`)
- Muestra nombre, modelo, capacidad, estado, piloto, destino y fecha de salida.
- Las naves **Disponibles se muestran primero** (ordenamiento hecho en el procedimiento
  almacenado).
- **Filtro por estado** y **búsqueda por nombre** con `fetch`, sin recargar la página, y con
  renderizado dinámico de la tabla.
- Validaciones: el estado debe ser uno de los valores permitidos y el nombre no puede superar
  50 caracteres (en JS y en PHP).

### Módulo 2 — Asignación de misión (`naves/mision`)
- Dropdown con **solo naves disponibles**, campos de piloto y destino, y fecha/hora actual del
  sistema.
- Al confirmar: cambia el estado a **En misión**, registra piloto, destino y fecha de salida
  (con la hora del servidor) y **redirige a la consulta de naves**.
- Se pide confirmación (`confirm`) antes de ejecutar la asignación, y las validaciones
  se muestran en tiempo real.
- Se envía por `fetch` (POST, JSON) y el servidor responde con JSON.

### JavaScript obligatorio
`fetch()`, `async/await`, `addEventListener`, validaciones en tiempo real, actualización
dinámica del DOM y confirmaciones antes de acciones críticas.

### Manejo de sesiones
Implementado con `$_SESSION`: el login crea la sesión (con `session_regenerate_id`), todas las
vistas exigen sesión (redirigen al login) y los endpoints JSON responden `401` con redirección
si la sesión expiró. El logout destruye la sesión y la cookie.

### Procedimientos almacenados

| Procedimiento | Uso |
|---------------|-----|
| `sp_listar_naves(estado, nombre)` | Consulta con filtros y orden (disponibles primero) |
| `sp_asignar_mision(id, piloto, destino)` | Asigna misión; transacción con `SELECT ... FOR UPDATE` y verificación de que la nave siga disponible |
| `sp_cambiar_estado_nave(id, nuevo_estado)` | Valida las transiciones de estado permitidas |
| `sp_registrar_nave(nombre, modelo, capacidad)` | Alta de una nave (queda Disponible) |
| `sp_listar_bitacora(limite)` | Últimos eventos de la bitácora |
| `sp_registrar_resultado_nave(...)` | Guarda el resultado de un combate del simulador |

Además hay un trigger, `trg_naves_after_update`, que registra en `BitacoraMisiones` cada
cambio de estado de una nave.

---

## 5. Extras opcionales

Estas funciones **no son requeridas por el enunciado**. Se agregaron como mejoras (con
autorización del profesor) y respetan sus restricciones: patrón MVC, sin librerías externas,
JavaScript externo y sin modificar la estructura base.

- **Dashboard "Centro de mando"** — tarjetas con el total de naves por estado, un radar
  orbital dibujado en `<canvas>` y una bitácora reciente. Se actualiza solo cada 10 segundos
  mediante `fetch` a `api/naves/telemetria`.
- **Registrar nave** — botón y modal en la consulta para dar de alta una nave nueva
  (`api/naves/crear`).
- **Acciones sobre el estado** — desde la consulta se puede finalizar una misión, enviar una
  nave a mantenimiento o habilitarla, con confirmación previa (`api/naves/estado`).
- **Bitácora de misiones** — tabla `BitacoraMisiones` alimentada por el trigger.
- **Simulador Táctico** (`naves/simulador`) — simulación de batalla en `<canvas>` con
  JavaScript puro. Usa las naves Disponibles o En misión como flota, y al finalizar guarda el
  reporte (`api/naves/batalla`): una nave que termina con integridad menor al 30 % pasa a
  Mantenimiento.
- **Paleta de comandos** — `Ctrl+K` (o `Cmd+K`) abre un buscador rápido para navegar o
  filtrar la flota.
- **Protección CSRF** — los endpoints que modifican datos exigen el token en la cabecera
  `X-CSRF-Token`.

---

## 6. Rutas

Todas se acceden como `index.php?url=<ruta>`.

| Método | Ruta | Descripción |
|--------|------|-------------|
| GET  | `login/index`          | Formulario de login |
| POST | `login/authenticate`   | Valida credenciales e inicia sesión |
| GET  | `logout`               | Cierra la sesión |
| GET  | `dashboard`            | Dashboard |
| GET  | `naves/consulta`       | Consulta de naves (acepta `?estado=` y `?nombre=`) |
| GET  | `naves/mision`         | Asignación de misión |
| GET  | `naves/simulador`      | Simulador táctico (extra) |
| GET  | `api/naves/listar`     | JSON: naves con filtros `estado` y `nombre` |
| GET  | `api/naves/disponibles`| JSON: naves disponibles |
| POST | `api/naves/mision`     | JSON: asigna una misión |
| POST | `api/naves/estado`     | JSON: finalizar misión / mantenimiento / habilitar (extra) |
| POST | `api/naves/crear`      | JSON: registrar nave (extra) |
| GET  | `api/naves/telemetria` | JSON: resumen, naves y bitácora (extra) |
| POST | `api/naves/batalla`    | JSON: guarda el reporte del simulador (extra) |

Las respuestas JSON siguen el formato `{ "ok": bool, "data": ..., "error": string|null }`.

---

## 7. Mapa con la rúbrica

| Criterio | Dónde se cumple |
|----------|-----------------|
| Base de datos (5) | `database/CasoEstudioNaves.sql` |
| Arquitectura MVC (15) | `NavesController`, `NavesModel`, vistas `consulta` y `mision`, menú en `header.php` |
| Uso correcto de Fetch (10) | `consulta.js` y `mision.js` |
| Validaciones JS/PHP (10) | Validación en tiempo real en JS; `NavesController` valida de nuevo; reglas de negocio en la BD |
| Procedimientos almacenados (5) | Sección 4 |
| UX dinámica y orden del código (5) | Renderizado dinámico, confirmaciones, mensajes de estado, JS externo, estructura MVC |
