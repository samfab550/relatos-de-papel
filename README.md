# Relatos de Papel · Tienda + Administración (proyecto único)

Un solo proyecto **React + Node.js** (HTML, CSS y JavaScript) que integra:

- **La tienda** (antes `DWFS_Relatos_de_Papel_Front`): es la aplicación principal y la única con login.
- **El área administrativa** (antes `relatos-admin`): ahora es una **ventana modal** que se abre desde el menú
  de la tienda (**Panel**) cuando se inicia sesión con una cuenta del personal. No tiene login propio.
- **Una sola base de datos:** el directorio `data/` (`db.json` + `uploads/`), compartido por los dos.

> Las normas de trabajo del equipo (ramas, PR, contrato de hooks) siguen en [`README.equipo.md`](README.equipo.md).

## Ejecutar (Linux Mint)

Necesitas **Node.js 20.19 o superior** (`node -v`). El de los repositorios de Mint suele ser antiguo:
instala uno actual con [nvm](https://github.com/nvm-sh/nvm) (`nvm install --lts`).

```bash
cd relatos-de-papel
npm install          # React, React Router, Vite y htm
npm run dev          # desarrollo: abre http://localhost:5173
```

`npm run dev` arranca dos procesos: el **servidor Node** (puerto 3000, lee y escribe `data/`) y **Vite**
(puerto 5173, recarga en caliente). Vite reenvía `/api` y `/uploads` al servidor.

| Script | Para qué |
|---|---|
| `npm run dev` | Desarrollo (Node + Vite) → http://localhost:5173 |
| `npm run build` | Compila el front en `dist/` |
| `npm start` | Producción: el servidor Node sirve `dist/` + API en http://localhost:3000 (`PORT=8080 npm start` para otro puerto) |
| `npm run serve` | `build` + `start` en un paso |
| `npm run db:reset` | Restaura `data/db.json` con los datos de ejemplo (`data/seed.json`) |
| `npm run lint` | Oxlint |

## Cuentas de prueba

| Correo | Clave | Tipo | Qué ve |
|---|---|---|---|
| ana@relatos.com | 1234 | Cliente (lectora) | Tienda, carrito, compras, perfil |
| luis@relatos.com | abcd | Cliente (lector) | Ídem |
| admin@relatos.com | admin123 | Personal · Administrador | Tienda + **Panel** con todos los módulos |
| admin@relatosdepapel.com | Admin2026! | Personal · Administrador | Ídem |
| diego.segura@relatosdepapel.com | Cambiar123 | Personal · Atención al cliente | Panel limitado a su rol; pide cambiar la clave |
| eustaquio.mendez@relatosdepapel.com | Cambiar123 | Personal (deshabilitado) | No puede entrar |

Cambia las claves de ejemplo antes de usarlo fuera de pruebas.

## Cómo funciona la integración

```
Login de la tienda ──► POST /api/login ──► servidor busca el correo en data/db.json
                                             ├─ en "usuarios" (personal)  → role "admin"   → aparece «Panel» en el menú
                                             └─ en "contactos" con clave  → role "customer" → solo tienda
Menú «Panel» ──► ventana modal del área administrativa (misma sesión, mismo token, sin volver a pedir clave)
```

- **Sesión única:** el token se guarda en `sessionStorage` y lo usan la tienda y el panel (`src/api/client.js`).
  Si caduca, el servidor responde 401 y la tienda cierra la sesión.
- **El panel respeta el rol:** el menú del panel y la API solo permiten los módulos del rol (tabla *Roles*).
- **Rutas:** `/admin` abre el panel; `/admin/libros`, `/admin/pedidos`, `/admin/ventas`… lo abren en ese módulo.
- **Al cerrar el panel** la tienda relee la base de datos y muestra al instante lo que se cambió.

### Una sola base de datos (`data/db.json`)

| Colección | La usa la tienda para… | La gestiona el panel en… |
|---|---|---|
| `libros` (500) | Catálogo, búsqueda, ficha, stock del carrito | **Libros** (precio, stock, portada, «Visible en la tienda») |
| `resenas` | Ficha del libro (solo las **aprobadas**) | **Reseñas** (aprobar / no aprobar) |
| `pedidos` | Comprar y «Mis pedidos» del perfil | **Pedidos web** (estado: Pagado, Enviado, Entregado, Cancelado) |
| `contactos` | Cuentas de clientes de la tienda | **Clientes** (con «Clave de la tienda en línea») |
| `usuarios`, `roles` | Cuentas del personal y permisos | **Usuarios**, **Roles** |
| `ventas`, `cupones`, `reclamos` | — | **Ventas en tienda**, **Cupones**, **Incidencias** |
| `auditoria` | `useCatalog().auditLog` | Se registra al crear, editar o retirar libros |

Una compra en la tienda y una venta en mostrador **descuentan el mismo stock**. Las portadas y adjuntos
subidos se guardan en `data/uploads/`. Las contraseñas se guardan con hash (scrypt), nunca en claro.

## Estructura

```
relatos-de-papel/
├── data/                 ← BASE DE DATOS ÚNICA
│   ├── db.json           datos en uso (se crea desde seed.json si no existe)
│   ├── seed.json         datos de ejemplo para npm run db:reset
│   └── uploads/          portadas, fotos y adjuntos
├── server/
│   ├── index.js          API REST (login compartido, tienda, administración) + sirve dist/
│   └── mappers.js        traduce libros: esquema de la base de datos ↔ forma de la tienda
├── scripts/              dev.js (Node + Vite) y reset-db.js
├── src/
│   ├── api/client.js     cliente HTTP y token compartidos
│   ├── admin/            área administrativa (React + htm) que se abre como ventana modal
│   │   ├── AdminPanel.js   ventana, módulos CRUD, ventas, cambio de clave
│   │   ├── modulos.js      configuración de cada módulo (modelo Penpot)
│   │   ├── core.js         utilidades, router interno, formularios, modales
│   │   └── admin.css       estilos con ámbito .rpa (no chocan con los de la tienda)
│   ├── context/          Auth, Catalog, Cart y AdminPanel (abre/cierra el panel)
│   ├── components/ views/ hooks/ utils/   la tienda
│   └── main.jsx, App.jsx
└── vite.config.js        proxy /api y /uploads → servidor Node en desarrollo
```

## Despliegue

La aplicación necesita un servidor Node que escriba en `data/`, así que **ya no sirve un hosting solo
estático** como Vercel (por eso se quitó `vercel.json`). Opciones: un VPS con `npm run serve` detrás de
nginx/Caddy con HTTPS, o Render/Railway con un disco persistente montado en `data/`. Si el volumen crece,
sustituye `db.json` por MySQL/PostgreSQL: toda la lógica de datos está en `server/index.js`.
