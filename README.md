# TorqueERP — Autopartes

Plataforma de especificación, arquitectura RBAC, verificación con datos de prueba (seeders) y documentación técnica viva para un sistema **ERP orientado a la distribución de autopartes**.

> **Estado actual (Fase 1):** Aplicación web **SPA en React 19 + TypeScript + Vite 8** con datos y persistencia local (`localStorage`). No requiere base de datos ni credenciales en la nube para ejecutarse o desplegarse en esta etapa.

---

## Contenido del proyecto

- **Landing page y gobierno RBAC:** 6 roles base (`ROL-ADM`, `ROL-COM`, `ROL-ALM`, `ROL-VTA`, `ROL-CAT`, `ROL-AUD`), creación de roles personalizados con validación de unicidad y **matriz editable de permisos** (`8 módulos × N roles`).
- **Simulador de acceso por rol:** vista previa de módulos habilitados/bloqueados y **enmascaramiento de campos sensibles (`RN-07`)** conectado a datos de prueba reales (`SEED_DATA`).
- **Requisitos y reglas de negocio:** `14` requisitos (`RF-01..09`, `RNF-01..05`) y `12` reglas de negocio (`RN-01..12`) con política de excepciones y filtros.
- **Documentación técnica interactiva y exportable a Word (`.docx`):**
  - Justificación del **patrón arquitectural** (Componentes + MVVM ligero en React y Arquitectura en Capas en Node.js frente a MVC clásico).
  - Justificación del modelo de base de datos **relacional (MySQL 8.0 InnoDB, 3NF)** frente a NoSQL.
  - **10 casos de uso (`CU-01..10`)**, stack tecnológico (`13` entradas) y diccionario de **15 tablas**.
  - **9 diagramas en alta resolución (2×):** `UML-01..08` + `UML-09` (ERD relacional de 15 tablas).
  - Exportación en **Word (`.docx`)**, **Markdown (`.md`)**, **JSON** y **PNG** por diagrama.
- **Testing y verificación con seeders:** suite automatizada de **22 pruebas (`TST-01..22`)** sobre **15 tablas relacionales (`155` registros seed)** y registro de **9 errores detectados y corregidos (`BUG-01..09`)**.

---

## Arquitectura

| Capa | Estado | Patrón y tecnologías |
| --- | --- | --- |
| **Frontend (actual)** | Implementado | Arquitectura orientada a componentes con flujo unidireccional + MVVM ligero (`React 19`, `TypeScript`, `Vite 8`, `Tailwind CSS v4`, `Lucide React`, `docx`, `HTML5 Canvas 2D`). |
| **Pruebas y Seeders** | Implementado | `tsx` + validador de dominio puro (`src/lib/domainRulesEngine.ts`, `src/lib/qaTestRunner.ts`, `src/data/seedData.ts`). |
| **Backend (Fase 2–3)** | Objetivo | Arquitectura en capas (`Routes → Auth/RBAC Middleware → Domain Services → Repositories SQL`) sobre `Node.js 22 LTS`, `Express`, `WebSockets (ws)` y `Zod`. |
| **Base de datos (Fase 2)** | Objetivo | **Relacional (RDBMS):** `MySQL 8.0 (InnoDB, utf8mb4_unicode_ci, 3NF)` con `15` tablas y transacciones `SELECT ... FOR UPDATE`. |
| **Cloud** | Objetivo | `Google Cloud Run (Gen 2)` + `Cloud SQL for MySQL` + `Secret Manager`. |

---

## Estructura principal del repositorio

```text
.
├── index.html                        # Entrada HTML y metadatos SEO/OG
├── package.json                      # Scripts de dev, build, lint y test
├── vite.config.ts                    # Config Vite + copia de src/assets hacia dist/
├── .env.example                      # Variables de entorno de referencia (sin secretos)
├── scripts/
│   └── run-tests.ts                  # Runner CLI de la suite de 22 pruebas con seeders
└── src/
    ├── App.tsx                       # Landing RBAC, filtros, modales y exportadores
    ├── components/
    │   ├── PermissionsMatrix.tsx     # Matriz interactiva Módulo × Rol
    │   ├── RoleModal.tsx             # Alta de roles con validación de código único
    │   ├── RoleWorkspacePreview.tsx  # Simulador RN-07 con seeders reales
    │   └── DocumentationSection.tsx  # Galería UML/ERD, Arquitectura, Casos de Uso, QA y Word
    ├── data/
    │   ├── erpBlueprint.ts           # Roles, matriz inicial, RF/RNF y RN-01..12
    │   ├── documentationData.ts      # Casos de uso, stack, arquitectura, BD y Bug Log
    │   └── seedData.ts               # Seeders locales para las 15 tablas (155 registros)
    └── lib/
        ├── domainRulesEngine.ts      # Validadores RN-01..RN-08 y serializador RN-07
        ├── qaTestRunner.ts           # Suite automatizada de 22 aserciones
        ├── umlCanvasRenderer.ts      # Generador PNG 2x (8 diagramas UML + ERD)
        └── generateWordDoc.ts        # Generador nativo OOXML (.docx)
```

---

## Ejecución local

### Requisitos previos

- **Node.js 20+** (recomendado **22 LTS**)
- **npm 10+**

### Pasos

```bash
# 1. Clonar el repositorio
git clone https://github.com/TU_USUARIO/TU_REPOSITORIO.git
cd TU_REPOSITORIO

# 2. Instalar dependencias
npm install

# 3. Iniciar servidor de desarrollo en http://localhost:3000
npm run dev
```

### Scripts disponibles

| Comando | Descripción |
| --- | --- |
| `npm run dev` | Inicia Vite en el puerto `3000` (`--host=0.0.0.0`). |
| `npm run build` | Compila la aplicación estática en `dist/` y copia `src/assets/`. |
| `npm run preview` | Sirve localmente el contenido compilado de `dist/`. |
| `npm run lint` | Ejecuta validación estricta de tipos TypeScript (`tsc --noEmit`). |
| `npm test` | Ejecuta las **22 pruebas automatizadas** con los seeders (`tsx scripts/run-tests.ts`). |

---

## Despliegue en Google Cloud Run (GCP)

En su estado actual (**SPA estática generada en `dist/`**), el contenedor de producción debe servir archivos estáticos escuchando en el puerto que inyecta Cloud Run (`PORT=8080`) y redirigiendo rutas desconocidas a `index.html`.

### 1. Prerrequisitos en Google Cloud

- Tener un proyecto de Google Cloud con facturación habilitada.
- Tener instalado y autenticado **Google Cloud CLI (`gcloud`)**.

```bash
# Iniciar sesión y seleccionar el proyecto
gcloud auth login
gcloud config set project TU_PROJECT_ID

# Definir región por defecto (ej. us-central1)
export REGION="us-central1"
export SERVICE_NAME="torque-erp"

# Habilitar APIs necesarias
gcloud services enable \
  run.googleapis.com \
  cloudbuild.googleapis.com \
  artifactregistry.googleapis.com
```

### 2. Agregar `Dockerfile`, `nginx.conf` y `.dockerignore`

Crea estos tres archivos en la raíz del repositorio antes de desplegar:

**`nginx.conf`** (configurado para puerto `8080` de Cloud Run y fallback SPA):

```nginx
server {
  listen 8080;
  server_name _;

  root /usr/share/nginx/html;
  index index.html;

  # Endpoint ligero para verificaciones de salud
  location = /healthz {
    access_log off;
    add_header Content-Type text/plain;
    return 200 "ok";
  }

  # Caché agresiva para recursos estáticos compilados
  location ~* \.(?:css|js|jpg|jpeg|png|svg|ico|woff2?)$ {
    expires 30d;
    add_header Cache-Control "public, immutable";
    try_files $uri =404;
  }

  # Fallback para SPA (React)
  location / {
    try_files $uri $uri/ /index.html;
  }
}
```

**`Dockerfile`** (build multi-etapa ligero con Node.js 22 + Nginx Alpine):

```dockerfile
# Etapa 1: compilación de la SPA con Vite
FROM node:22-alpine AS builder
WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run lint && npm test && npm run build

# Etapa 2: servidor estático en puerto 8080 (Cloud Run)
FROM nginx:1.27-alpine AS runner
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 8080
CMD ["nginx", "-g", "daemon off;"]
```

**`.dockerignore`**:

```text
node_modules
dist
.git
.env
.env.*
!.env.example
*.log
```

> **Nota sobre imágenes en `src/assets/`:** `vite.config.ts` incluye un plugin que copia `src/assets` hacia `dist/src/assets` durante `npm run build`, por lo que las rutas `/src/assets/images/...` funcionan sin ajustes adicionales dentro de Nginx.

### 3. Probar la imagen Docker en local (opcional)

```bash
docker build -t torque-erp:local .
docker run --rm -p 8080:8080 torque-erp:local
# Abrir http://localhost:8080 y verificar http://localhost:8080/healthz
```

### 4. Desplegar directamente en Cloud Run desde el código fuente

```bash
gcloud run deploy "$SERVICE_NAME" \
  --source . \
  --region "$REGION" \
  --platform managed \
  --allow-unauthenticated \
  --port 8080 \
  --cpu 1 \
  --memory 256Mi \
  --min-instances 0 \
  --max-instances 5
```

Al finalizar, `gcloud` imprimirá la **URL HTTPS pública** del servicio (ej. `https://torque-erp-xxxxxxxxxx-uc.a.run.app`).

---

## Despliegue continuo (CI/CD) desde GitHub

### Opción A: Trigger nativo de Cloud Build (recomendado)

1. Ve a **Google Cloud Console → Cloud Run → Crear servicio** (o editar el existente).
2. Selecciona **Implementar continuamente nuevas revisiones desde un repositorio de código fuente**.
3. Conecta tu repositorio de **GitHub**, elige la rama principal (`main`) y selecciona **Dockerfile** (`/Dockerfile`).
4. Cada `git push` a `main` ejecutará automáticamente `npm run lint`, `npm test`, `npm run build`, publicará la imagen en Artifact Registry y actualizará la revisión en Cloud Run.

### Opción B: GitHub Actions (con Workload Identity o Service Account)

Ejemplo mínimo en `.github/workflows/deploy-cloud-run.yml`:

```yaml
name: Deploy to Cloud Run

on:
  push:
    branches: ["main"]

jobs:
  deploy:
    runs-on: ubuntu-latest
    permissions:
      contents: read
      id-token: write

    steps:
      - name: Checkout código
        uses: actions/checkout@v4

      - name: Validar tipos y ejecutar suite QA (seeders)
        uses: actions/setup-node@v4
        with:
          node-version: "22"
          cache: "npm"
      - run: npm ci
      - run: npm run lint && npm test && npm run build

      - name: Autenticar en GCP
        uses: google-github-actions/auth@v2
        with:
          workload_identity_provider: ${{ secrets.GCP_WORKLOAD_IDENTITY_PROVIDER }}
          service_account: ${{ secrets.GCP_DEPLOY_SA }}

      - name: Desplegar en Cloud Run
        uses: google-github-actions/deploy-cloud-run@v2
        with:
          service: torque-erp
          region: us-central1
          source: .
          flags: --allow-unauthenticated --port=8080
```

---

## Preparación para Fase 2: Conectar Cloud SQL for MySQL 8.0 + Secret Manager

Cuando se habilite el backend Node.js/Express con MySQL 8.0 (actualmente **no aprovisionado** por decisión de diseño), la conexión recomendada desde Cloud Run utiliza **Cloud SQL Auth Proxy (socket Unix)** y **Secret Manager**:

```bash
# 1. Crear instancia MySQL 8.0 (ejemplo)
gcloud sql instances create torque-mysql \
  --database-version=MYSQL_8_0 \
  --region="$REGION" \
  --tier=db-f1-micro

# 2. Crear base de datos y usuario
gcloud sql databases create torque_erp --instance=torque-mysql

# 3. Guardar contraseña en Secret Manager (nunca en código ni en .env)
echo -n "TU_PASSWORD_SEGURA" | \
  gcloud secrets create torque-mysql-password --data-file=-

# 4. Conectar Cloud SQL e inyectar variables en el servicio backend de Cloud Run
gcloud run deploy torque-erp-api \
  --source . \
  --region "$REGION" \
  --add-cloudsql-instances "TU_PROJECT_ID:${REGION}:torque-mysql" \
  --set-env-vars "MYSQL_DATABASE=torque_erp,MYSQL_USER=torque_app,MYSQL_SOCKET_PATH=/cloudsql/TU_PROJECT_ID:${REGION}:torque-mysql" \
  --set-secrets "MYSQL_PASSWORD=torque-mysql-password:latest"
```

Consulta `.env.example` para ver el listado completo de variables previstas para la migración.

---

## Solución de problemas frecuentes en Cloud Run

- **Error `Container failed to start and listen on PORT=8080`:** confirma que `nginx.conf` escuche exactamente en `8080` (no `80`) y que el comando de despliegue use `--port 8080`.
- **Error `404` al recargar rutas:** verifica que `location /` incluya `try_files $uri $uri/ /index.html;`.
- **Imágenes faltantes en producción:** asegúrate de no eliminar el plugin `copy-unbundled-src-assets` en `vite.config.ts`.
- **Falla el build de Docker en `npm run test`:** ejecuta `npm run lint && npm test` en local antes de subir cambios a GitHub.

---

## Licencia

Uso interno / académico según los términos del repositorio.
