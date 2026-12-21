# Relatos de Papel · Tienda + Administración (proyecto único)

Un solo proyecto **React + Node.js** (HTML, CSS y JavaScript) que integra:

- **La tienda** (antes `DWFS_Relatos_de_Papel_Front`): es la aplicación principal y la única con login.
- **El área administrativa** (antes `relatos-admin`): ahora es una **ventana modal** que se abre desde el menú
  de la tienda (**Panel**) cuando se inicia sesión con una cuenta del personal. No tiene login propio.
- **Una sola base de datos:** el directorio `data/` (`db.json` + `uploads/`), compartido por los dos.

> Las normas de trabajo del equipo (ramas, PR, contrato de hooks) siguen en [`README.equipo.md`](README.equipo.md).

## Ejecutar (Linux Mint)

Necesitas **Node.js 22.12 o superior** (`node -v`); lo exige `@vercel/blob` 3, la versión sin
vulnerabilidades conocidas. El de los repositorios de Mint suele ser antiguo: instala uno actual con
[nvm](https://github.com/nvm-sh/nvm) (`nvm install 22` o `nvm install --lts`).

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

- **Sesión única:** el token (firmado, caduca a las 12 h) se guarda en `sessionStorage` y lo usan la tienda y
  el panel (`src/api/client.js`). Si caduca, el servidor responde 401 y la tienda cierra la sesión.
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
│   ├── app.js            API REST (login compartido, tienda, administración)
│   ├── storage.js        dónde vive data/: carpeta local o Vercel Blob
│   ├── index.js          servidor local: app.js + sirve dist/
│   └── mappers.js        traduce libros: esquema de la base de datos ↔ forma de la tienda
├── api/servidor.js       función de Vercel (usa server/app.js)
├── vercel.json           build de Vite + reescrituras /api y /uploads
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

## Despliegue en Vercel

En Vercel el disco de las funciones no guarda cambios, así que allí la carpeta `data/` vive en un
**almacén privado de Vercel Blob** con la misma estructura (`data/db.json` y `data/uploads/…`).
El código lo detecta solo (`server/storage.js`); en tu PC sigue usando la carpeta `data/`.

1. **Sube el proyecto a GitHub** (la carpeta `relatos-de-papel`, con `vercel.json`).
2. En [vercel.com](https://vercel.com) → **Add New… → Project** → importa el repositorio.
   - Si `relatos-de-papel` no está en la raíz del repositorio, pon esa carpeta en **Root Directory**.
   - Framework: **Vite** (lo toma de `vercel.json`). No cambies los comandos de build.
3. **Crea la base de datos:** en el proyecto → **Storage → Create → Blob** → elige acceso **Private**
   → conéctalo al proyecto (entornos *Production* y *Preview*). Vercel añade solo las variables
   (`BLOB_STORE_ID`, o `BLOB_READ_WRITE_TOKEN` si marcas esa opción).
4. *(Recomendado)* **Settings → Environment Variables** → `SESSION_SECRET` = una cadena larga al azar
   (`openssl rand -hex 32`). Si no la pones, se genera una y se guarda dentro de la base de datos.
5. **Deployments → Redeploy** (hace falta volver a desplegar después de conectar el almacén).

En la primera petición, el servidor copia `data/seed.json` al almacén: la tienda arranca con los
500 libros y las cuentas de prueba. Para volver a empezar, borra `data/db.json` en **Storage → tu Blob
store → Browser** y recarga la página.

También puedes desplegar desde la terminal: `npx vercel` (vista previa) y `npx vercel --prod`.

**Cómo queda montado en Vercel**

| Ruta | Quién la atiende |
|---|---|
| `/`, `/home`, `/books/…`, `/admin`… | `dist/` (Vite), con vuelta a `index.html` para React Router |
| `/api/…` y `/uploads/…` | la función `api/servidor.js` (reescritura en `vercel.json`), que usa `server/app.js` |

**Límites a tener en cuenta**

- Si despliegas **sin conectar el Blob store**, la tienda funciona pero guarda en `/tmp`:
  los cambios se pierden cuando Vercel recicla la función. Sirve solo para enseñar la interfaz.
- Las portadas y adjuntos subidos desde el panel tienen un máximo de **3 MB** en Vercel
  (el cuerpo de una petición no puede pasar de 4,5 MB).
- Toda la base de datos es un único JSON: si dos personas guardan a la vez en el mismo segundo,
  gana la última escritura. Para un proyecto de clase y una demo es suficiente; para una tienda real,
  cambia `server/storage.js` por una base de datos (PostgreSQL, MySQL…).
- Cada petición a la API lee el almacén (si nada cambió, la respuesta es mínima). Revisa el uso de
  Blob en el panel de Vercel si el plan es Hobby.

## Otras opciones de despliegue

Cualquier servidor con Node 22.12+: `npm install && npm run serve` (detrás de nginx o Caddy con HTTPS).
Ahí se usa la carpeta `data/` directamente.
