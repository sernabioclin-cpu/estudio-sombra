# 🩺 Estudio de Sombra — Guía de Implementación

**Hospital General Reynosa "Dr. José María Cantú Garza"**  
Subdirección de Planeación y Calidad · IMSS-Bienestar · CLUES: TSIMB001260

---

## Arquitectura

```
GitHub Pages (React app)  ──GET──►  Apps Script Web App  ──►  Google Sheets
sernabioclin-cpu.github.io/estudio-sombra/                    (base de datos)
```

- **Sin backend propio**: todo vive en Google Sheets vía Apps Script
- **Patrón GET-only**: sin CORS ni problemas de POST (igual que QUIROX)
- **Datos compartidos**: todos los usuarios ven el mismo tablero en tiempo real

---

## PASO 1 — Crear el Google Sheet

1. Abre [sheets.google.com](https://sheets.google.com) con tu cuenta Google.
2. Crea una hoja nueva. Llámala: `EstudioDeSombra_BD`
3. **Copia el ID** de la URL:  
   `https://docs.google.com/spreadsheets/d/`**`1ABC...xyz`**`/edit`  
   *(lo necesitas en el Paso 2)*

---

## PASO 2 — Publicar el Apps Script

1. En el mismo Google Sheet, ve a **Extensiones → Apps Script**
2. Borra todo el contenido del editor y **pega el contenido de `apps-script/Code.gs`**
3. En la línea 8, reemplaza el ID:
   ```javascript
   const SS_ID = "TU_SPREADSHEET_ID_AQUI";
   // → reemplaza con el ID que copiaste en el Paso 1
   ```
4. **Guarda** (Ctrl+S). Ponle nombre al proyecto: `EstudioDeSombra`
5. Ejecuta la función `setup()` manualmente:
   - En el menú desplegable de funciones (arriba al centro), selecciona **`setup`**
   - Haz clic en **▶ Ejecutar**
   - Acepta los permisos cuando te los pida (Google te pedirá autorizar acceso a Sheets)
   - Verifica en el Log que diga: `Setup completado ✓`
6. **Publicar como Web App**:
   - Clic en **Implementar → Nueva implementación**
   - Tipo: **Aplicación web**
   - Descripción: `EstudioDeSombra v1`
   - Ejecutar como: **Yo**
   - Quién tiene acceso: **Cualquier usuario** (Anyone)
   - Clic en **Implementar**
   - **Copia la URL** que aparece (termina en `/exec`)  
     Ejemplo: `https://script.google.com/macros/s/AKfy.../exec`

---

## PASO 3 — Configurar la URL en la app React

Abre el archivo `src/api.js` y reemplaza la URL:

```javascript
// Línea 5:
export const SCRIPT_URL = "TU_APPS_SCRIPT_URL_AQUI";
// → pega aquí la URL del Paso 2
```

Ejemplo final:
```javascript
export const SCRIPT_URL = "https://script.google.com/macros/s/AKfy.../exec";
```

---

## PASO 4 — Crear repositorio en GitHub

```bash
# En tu computadora, en la carpeta del proyecto:
git init
git add .
git commit -m "feat: Estudio de Sombra v1.0"

# Crea el repo en GitHub (desde github.com → New repository)
# Nombre sugerido: estudio-sombra
# Visibility: Public (necesario para GitHub Pages gratis)

git remote add origin https://github.com/sernabioclin-cpu/estudio-sombra.git
git branch -M main
git push -u origin main
```

---

## PASO 5 — Compilar y publicar en GitHub Pages

```bash
# Instala dependencias
npm install

# Compila la app
npm run build
# Genera la carpeta dist/

# Publica en GitHub Pages
# Opción A: usando gh-pages (recomendado)
npm install -D gh-pages

# Agrega en package.json → "scripts":
#   "deploy": "gh-pages -d dist"
npm run deploy

# Opción B: sube dist/ manualmente a la rama gh-pages
git checkout -b gh-pages
cp -r dist/* .
git add . && git commit -m "deploy"
git push origin gh-pages
git checkout main
```

### Activar GitHub Pages:
1. Ve a tu repo en GitHub → **Settings → Pages**
2. Source: **Deploy from branch**
3. Branch: **`gh-pages`** → carpeta **`/ (root)`**
4. Guarda. En ~2 minutos estará disponible en:  
   `https://sernabioclin-cpu.github.io/estudio-sombra/`

---

## PASO 6 — Verificar

Abre la URL y prueba con las credenciales seed:
- **Email**: `admin@imssbienestar.gob.mx`
- **Contraseña**: `admin123`

En Google Sheets deberías ver 4 hojas creadas:
- `usuarios` — con el admin seed
- `unidades` — con las 7 unidades seed
- `sesiones` — vacía inicialmente
- `observaciones` — vacía inicialmente

---

## Actualizaciones futuras

Cada vez que hagas cambios al código:

```bash
npm run build
npm run deploy   # si usas gh-pages
```

Para cambios solo al Apps Script: editar directamente en Google Apps Script → **Implementar → Administrar implementaciones → Nueva versión**.

---

## Credenciales por defecto

| Campo | Valor |
|-------|-------|
| Email | admin@imssbienestar.gob.mx |
| Contraseña | admin123 |
| Rol | Administrador |

> ⚠️ **Importante**: cambia la contraseña del admin desde el panel de Usuarios después del primer login.

---

## Estructura del proyecto

```
estudio-sombra/
├── apps-script/
│   └── Code.gs          ← Pegar en Google Apps Script
├── src/
│   ├── main.jsx         ← Entry point React
│   ├── App.jsx          ← Aplicación completa
│   └── api.js           ← Capa de comunicación con Apps Script
├── index.html
├── package.json
├── vite.config.js       ← base: '/estudio-sombra/'
└── README.md
```

---

*Desarrollado y administrado por la Subdirección de Planeación y Calidad*  
*Hospital General Reynosa "Dr. José María Cantú Garza" · IMSS-Bienestar · 2026*
