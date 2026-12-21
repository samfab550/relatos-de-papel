# 📚 Relatos de Papel · Front-end

SPA de una librería online hecha con **React 19 + React Router 7 + Vite**, para la **Actividad 1 de Desarrollo Web Full Stack** (Máster UNIR). Incluye el MVP definido en DGPS y MDCS, con datos simulados (sin back-end).

- **Despliegue (*preview* de `feature/auth-routing`):** https://dwfs-relatos-de-papel-front-git-feature-auth-routing-dwfs1.vercel.app/
  > ⚠️ Hoy devuelve **403** y pide iniciar sesión en Vercel: tiene activada la *Deployment Protection*, así que solo la abre quien esté dentro de la cuenta. Hay que desactivarla en Vercel → Settings → Deployment Protection para que el corrector pueda entrar.
- **Despliegue de producción (`main`):** _pendiente: es esta URL la que va en `url-despliegue.txt` y en la entrega_
- **Entrega:** 18-12-2026, 17:59 (hora de Ecuador) · **entrega interna del grupo: 17-12-2026**


> ℹ️ **Proyecto integrado:** la tienda y el área administrativa ya son un solo proyecto con un servidor Node y una sola base de datos en `data/`. Para ejecutarlo usa las instrucciones del [README principal](README.md) (`npm install` y `npm run dev`). Lo que sigue son las normas del equipo.

---

## 🔒 Regla principal: solo `@Jonathanpaez` integra cambios en `main`

- **Nadie hace `push` directo a `main`**: GitHub lo rechaza.
- Todo cambio entra por **pull request** y necesita la **aprobación de `@Jonathanpaez`** (P1, líder técnico), definido en [`.github/CODEOWNERS`](.github/CODEOWNERS).
- **Solo `@Jonathanpaez` pulsa "Merge"**, aunque el PR ya esté aprobado.
- Cada PR genera un **despliegue *preview*** en Vercel: se prueba ahí antes de aprobar. Al integrar en `main`, Vercel despliega producción automáticamente.

---

## 👥 Equipo

| Rol | Persona | Rama | Área |
|---|---|---|---|
| **P1 · Líder técnico** | Jonathan Páez (`@Jonathanpaez`) | `feature/auth-routing` | Estructura del proyecto, rutas, sesión, búsqueda, vista de libro, despliegue |
| **P2 · Catálogo** | _Integrante 2_ | `feature/catalogo` | 500 libros con IA, contexto del catálogo, página principal, paginación, landing |
| **P3 · Compra** | _Integrante 3_ | `feature/compra` | Contexto del carrito, panel del carrito, checkout, perfil |
| **P4 · Administración y calidad** | _Integrante 4_ | `feature/admin-estilos` | Panel de administración, alta y edición de libros, estilos, accesibilidad, pruebas y entrega |

---

## ▶️ Cómo ejecutarlo

El proyecto está en la carpeta `relatos-de-papel`:

```bash
cd relatos-de-papel
npm install      # descarga las dependencias (node_modules no se sube al repositorio)
npm run dev      # http://localhost:5173
```

| Script | Para qué |
|---|---|
| `npm run dev` | Servidor de desarrollo con recarga en caliente |
| `npm run lint` | Revisa el código con Oxlint |
| `npm run build` | Genera la versión de producción en `dist/` (lo mismo que hace Vercel) |
| `npm run preview` | Sirve `dist/` en local para probar la versión de producción |

Usuarios de prueba: `ana@relatos.com / 1234` (lectora) · `admin@relatos.com / admin123` (administrador).

---

## 🔀 Cómo trabajar

```bash
git checkout main
git pull origin main                 # 1. Trae lo último de main
git checkout feature/<tu-area>       # 2. Trabaja SIEMPRE en tu rama
git merge main                       # 3. Mantén tu rama al día con main
# ... programa ...
npm run lint && npm run build        # 4. Sin errores antes de subir
git add .
git commit -m "Añade CartPanel con cambio de cantidad"
git push origin feature/<tu-area>    # 5. Sube tu rama
# 6. En GitHub: "Compare & pull request" hacia main → @Jonathanpaez revisa e integra
```

### Normas
1. **Una rama por área** (tabla de arriba). Si necesitas una rama corta: `feature/compra-checkout`.
2. **Nunca `push` a `main`.** Siempre *pull request* hacia `main`, aprobado e integrado por `@Jonathanpaez`.
3. Antes de abrir el PR: `git merge main`, `npm run lint` y `npm run build` **sin errores**.
4. **Commits en español y en imperativo:** `Añade…`, `Corrige…`, `Elimina…`.
5. **Archivos con dueño único:**
   - `src/main.jsx` y `src/App.jsx` → solo **P1**. Si necesitas una ruta nueva, pídesela.
   - `src/index.css` → solo **P4**. Los demás estilos van en un `.css` por componente, junto a su `.jsx`.
6. **No cambies el contrato** de un hook compartido sin avisar al grupo (tabla de abajo).
7. Apunta cada prompt de IA en la hoja compartida del grupo: fecha, herramienta, prompt, resultado, correcto/parcial/incorrecto, líneas y minutos ahorrados.
8. Nada de `console.log` olvidados ni de `node_modules` en los commits.

### Contrato entre áreas
| Hook | Dueño | Devuelve |
|---|---|---|
| `useAuth()` | P1 | `{ user, isAdmin, orders, login, logout, addOrder }` |
| `useCatalog()` | P2 | `{ books, auditLog, getBook, addBook, updateBook, setActive, checkStock, discountStock }` |
| `useCart()` | P3 | `{ lines, totalItems, totalPrice, addToCart, updateQuantity, removeFromCart, clearCart, stockOf }` |
| `useBooks()` | P1 | `{ books, loading, error }` (solo libros activos) |
| `useBookSearch(books)` | P1 | `{ term, setTerm, results, query, tooShort, clear }` |
| `usePagination(items, size)` | P2 | `{ page, totalPages, pageItems, goToPage }` |

---

## 🗂️ Estructura

```
relatos-de-papel/src/
├── main.jsx          ← BrowserRouter + Providers (P1)
├── App.jsx           ← todas las rutas (P1)
├── index.css         ← estilos globales (P4)
├── components/       ← una carpeta por componente
├── views/            ← una vista por ruta
├── context/          ← Auth (P1), Catalog (P2), Cart (P3)
├── hooks/            ← custom hooks
├── data/             ← datos simulados: books.js, users.js
└── utils/            ← funciones auxiliares
```

## 🚦 Rutas
| Ruta | Vista | Acceso |
|---|---|---|
| `/` | Landing | Público |
| `/login`, `/forgot-password` | Login, recuperar contraseña (sin menú) | Público |
| `/home` | Página principal con búsqueda por título | Público |
| `/books/:bookId` | Vista de libro (único sitio para añadir al carrito) | Público |
| `/checkout`, `/profile` | Checkout, perfil | 🔒 Sesión |
| `/admin`, `/admin/books/new`, `/admin/books/:bookId/edit` | Panel, alta, edición | 🔑 Rol admin |
| `*` | Página no encontrada | Público |

---

## ✅ Definición de terminado (para cada historia)
- [ ] Cumple sus criterios de aceptación en local y en el despliegue *preview*.
- [ ] `npm run lint` y `npm run build` sin errores.
- [ ] PR aprobado e integrado por `@Jonathanpaez`.
- [ ] Prompts de IA apuntados en la hoja del grupo.
- [ ] Su autor sabe explicar el código y los conceptos de clase que usa.

## 📅 Hitos
| Hito | Fecha | Qué debe estar en `main` |
|---|---|---|
| H0 | 01-12 | Estructura desplegada en Vercel; equipo con acceso |
| H1 | 06-12 | Los 3 contextos reales y los 500 libros |
| H2 | 11-12 | Todas las vistas funcionando |
| H3 | 14-12 | Pruebas de aceptación superadas; estilos finales |
| H4 | 17-12 | Vídeo grabado y `.7z` entregado por 2 integrantes |
