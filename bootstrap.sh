#!/usr/bin/env bash
set -euo pipefail

# Rial – multi-tenant FINTRAC portal (Django + DRF + React + Vite + Tailwind)
# Usage:
#   1) Save as bootstrap.sh, then:  chmod +x bootstrap.sh
#   2) Run: ./bootstrap.sh rial
#   3) cd rial && docker compose up --build

APP_NAME=${1:-rial}
ROOT_DIR="$APP_NAME"

say() { printf "\n\033[1;32m[ Rial ]\033[0m %s\n" "$*"; }

mkdir -p "$ROOT_DIR" && cd "$ROOT_DIR"

dirname backend frontend deploy .vscode >/dev/null 2>&1 || true

say "Creating folder structure"
mkdir -p backend/apps/{accounts,tenants,codesets,audit,api}
mkdir -p backend/rial_core backend/config backend/scripts
mkdir -p frontend/src/{app/{pages,components,routes,store,ui},assets}
mkdir -p deploy

say "Writing backend files"
# ---------------- backend Python env ----------------
cat > backend/pyproject.toml << 'PY'
[tool.ruff]
line-length = 100
select = ["E","F","I","UP","B","C4","SIM"]

[tool.pytest.ini_options]
minversion = "7.0"
addopts = "-q"
PY

cat > backend/requirements.txt << 'REQ'
Django==5.0.6
 djangorestframework==3.15.2
 django-cors-headers==4.4.0
 djangorestframework-simplejwt==5.3.1
 drf-spectacular==0.27.2
 django-environ==0.11.2
 django-otp==1.4.0
 psycopg2-binary==2.9.9
 celery==5.4.0
 redis==5.0.7
 python-dateutil==2.9.0
 boto3==1.34.162
 django-storages==1.14.4
 cryptography==43.0.1
 gunicorn==22.0.0
REQ

cat > backend/manage.py << 'PY'
#!/usr/bin/env python
import os, sys
if __name__ == "__main__":
    os.environ.setdefault("DJANGO_SETTINGS_MODULE", "rial_core.settings")
    from django.core.management import execute_from_command_line
    execute_from_command_line(sys.argv)
PY
chmod +x backend/manage.py

# ---------------- settings ----------------
cat > backend/rial_core/__init__.py << 'PY'
PY

cat > backend/rial_core/settings.py << 'PY'
from pathlib import Path
import environ
import os

BASE_DIR = Path(__file__).resolve().parent.parent

env = environ.Env(
    DEBUG=(bool, False),
    SECRET_KEY=(str, "changeme"),
    ALLOWED_HOSTS=(list, ["*"]),
    DB_NAME=(str, "rial"), DB_USER=(str, "rial"), DB_PASSWORD=(str, "rialpass"),
    DB_HOST=(str, "db"), DB_PORT=(int, 5432),
    REDIS_URL=(str, "redis://redis:6379/0"),
)
if os.path.exists(BASE_DIR / ".env"):
    environ.Env.read_env(BASE_DIR / ".env")

SECRET_KEY = env("SECRET_KEY")
DEBUG = env("DEBUG")
ALLOWED_HOSTS = env("ALLOWED_HOSTS")

INSTALLED_APPS = [
    "django.contrib.admin",
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",
    "rest_framework",
    "corsheaders",
    "drf_spectacular",
    # Rial apps
    "apps.accounts",
    "apps.tenants",
    "apps.codesets",
    "apps.audit",
    "apps.api",
]

MIDDLEWARE = [
    "corsheaders.middleware.CorsMiddleware",
    "django.middleware.security.SecurityMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
    "apps.tenants.middleware.CompanyScopeMiddleware",
]

ROOT_URLCONF = "rial_core.urls"
TEMPLATES = [{
    "BACKEND": "django.template.backends.django.DjangoTemplates",
    "DIRS": [],
    "APP_DIRS": True,
    "OPTIONS": {"context_processors": [
        "django.template.context_processors.debug",
        "django.template.context_processors.request",
        "django.contrib.auth.context_processors.auth",
        "django.contrib.messages.context_processors.messages",
    ]},
}]
WSGI_APPLICATION = "rial_core.wsgi.application"

DATABASES = {
    "default": {
        "ENGINE": "django.db.backends.postgresql",
        "NAME": env("DB_NAME"),
        "USER": env("DB_USER"),
        "PASSWORD": env("DB_PASSWORD"),
        "HOST": env("DB_HOST"),
        "PORT": env("DB_PORT"),
    }
}

AUTH_PASSWORD_VALIDATORS = [
    {"NAME": "django.contrib.auth.password_validation.UserAttributeSimilarityValidator"},
    {"NAME": "django.contrib.auth.password_validation.MinimumLengthValidator"},
]

LANGUAGE_CODE = "en-ca"
TIME_ZONE = "America/Toronto"
USE_I18N = True
USE_TZ = True

STATIC_URL = "/static/"
STATIC_ROOT = BASE_DIR / "static"
DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"

REST_FRAMEWORK = {
    "DEFAULT_SCHEMA_CLASS": "drf_spectacular.openapi.AutoSchema",
    "DEFAULT_AUTHENTICATION_CLASSES": (
        "rest_framework_simplejwt.authentication.JWTAuthentication",
    ),
}
SPECTACULAR_SETTINGS = {"TITLE": "Rial API", "VERSION": "1.0.0"}

CORS_ALLOW_ALL_ORIGINS = True

# Company scope header key (X-Company-ID) as default; can be cookie/token-based later
COMPANY_HEADER_KEY = "HTTP_X_COMPANY_ID"
PY

cat > backend/rial_core/urls.py << 'PY'
from django.contrib import admin
from django.urls import path, include
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/schema/", SpectacularAPIView.as_view(), name="schema"),
    path("api/docs/", SpectacularSwaggerView.as_view(url_name="schema")),
    path("api/v1/", include("apps.api.urls")),
]
PY

cat > backend/rial_core/wsgi.py << 'PY'
import os
from django.core.wsgi import get_wsgi_application
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'rial_core.settings')
application = get_wsgi_application()
PY

# ---------------- basic apps ----------------
cat > backend/apps/tenants/middleware.py << 'PY'
from django.http import HttpResponseBadRequest
from django.conf import settings
from .models import Company

class CompanyScopeMiddleware:
    def __init__(self, get_response):
        self.get_response = get_response
    def __call__(self, request):
        header = settings.COMPANY_HEADER_KEY
        company_id = request.META.get(header)
        if company_id is None:
            return HttpResponseBadRequest("Missing X-Company-ID header")
        request.company = Company.objects.filter(id=company_id).first()
        if request.company is None:
            return HttpResponseBadRequest("Invalid company")
        return self.get_response(request)
PY

cat > backend/apps/tenants/models.py << 'PY'
from django.db import models
class Company(models.Model):
    name = models.CharField(max_length=200)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    def __str__(self):
        return self.name
PY

cat > backend/apps/accounts/models.py << 'PY'
from django.contrib.auth.models import AbstractUser
from django.db import models
class User(AbstractUser):
    company = models.ForeignKey('tenants.Company', null=True, blank=True, on_delete=models.SET_NULL)
    # future: 2FA flags, device/session tracking
PY

cat > backend/apps/codesets/models.py << 'PY'
from django.db import models
class CodeSet(models.Model):
    key = models.CharField(max_length=100, unique=True)
    name = models.CharField(max_length=200)
    tenant_extendable = models.BooleanField(default=False)
    def __str__(self):
        return self.key
class CodeValue(models.Model):
    codeset = models.ForeignKey(CodeSet, on_delete=models.CASCADE)
    value = models.CharField(max_length=120)
    label = models.CharField(max_length=240)
    is_active = models.BooleanField(default=True)
    sort_order = models.IntegerField(default=0)
    company = models.ForeignKey('tenants.Company', null=True, blank=True, on_delete=models.CASCADE)
    class Meta:
        unique_together = ("codeset", "value", "company")
PY

cat > backend/apps/audit/models.py << 'PY'
from django.db import models
class AuditEvent(models.Model):
    scope = models.CharField(max_length=10, choices=[("owner","owner"),("tenant","tenant")])
    company = models.ForeignKey('tenants.Company', null=True, blank=True, on_delete=models.SET_NULL)
    actor = models.ForeignKey('accounts.User', null=True, blank=True, on_delete=models.SET_NULL)
    action = models.CharField(max_length=120)
    object_type = models.CharField(max_length=120)
    object_id = models.CharField(max_length=64)
    ip = models.GenericIPAddressField(null=True, blank=True)
    user_agent = models.TextField(blank=True)
    metadata = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
PY

cat > backend/apps/api/urls.py << 'PY'
from django.urls import path
from .views import health, codeset_values
urlpatterns = [
    path("health", health),
    path("codesets/<str:key>/values", codeset_values),
]
PY

cat > backend/apps/api/views.py << 'PY'
from rest_framework.response import Response
from rest_framework.decorators import api_view, permission_classes
from rest_framework import status
from apps.codesets.models import CodeSet, CodeValue

@api_view(["GET"]) 
def health(request):
    return Response({"status": "ok", "company": getattr(request, "company", None).id if getattr(request, "company", None) else None})

@api_view(["GET"]) 
def codeset_values(request, key: str):
    cs = CodeSet.objects.filter(key=key).first()
    if not cs:
        return Response({"detail": "codeset not found"}, status=status.HTTP_404_NOT_FOUND)
    q = CodeValue.objects.filter(codeset=cs, is_active=True).order_by("sort_order", "label")
    # restrict to tenant-specific + global
    q = q.filter(company__in=[None, getattr(request, "company", None)])
    data = [{"value": v.value, "label": v.label} for v in q]
    return Response({"codeset": key, "values": data})
PY

cat > backend/Dockerfile << 'DOCK'
FROM python:3.12-slim
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1
WORKDIR /app
RUN apt-get update && apt-get install -y build-essential libpq-dev && rm -rf /var/lib/apt/lists/*
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY . .
CMD ["gunicorn","-b","0.0.0.0:8000","rial_core.wsgi:application"]
DOCK

cat > backend/.env.example << 'ENV'
DEBUG=True
SECRET_KEY=dev-secret
ALLOWED_HOSTS=["*"]
DB_NAME=rial
DB_USER=rial
DB_PASSWORD=rialpass
DB_HOST=db
DB_PORT=5432
REDIS_URL=redis://redis:6379/0
ENV

# ---------------- frontend ----------------
say "Writing frontend files"
cat > frontend/package.json << 'PKG'
{
  "name": "rial-frontend",
  "version": "0.1.0",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview"
  },
  "dependencies": {
    "react": "^18.3.1",
    "react-dom": "^18.3.1"
  },
  "devDependencies": {
    "@types/react": "^18.3.3",
    "@types/react-dom": "^18.3.0",
    "typescript": "^5.5.4",
    "vite": "^5.4.0",
    "tailwindcss": "^3.4.9",
    "postcss": "^8.4.41",
    "autoprefixer": "^10.4.20"
  }
}
PKG

cat > frontend/index.html << 'HTML'
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Rial Portal</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
HTML

cat > frontend/tailwind.config.js << 'JS'
/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: { extend: {} },
  plugins: [],
};
JS

cat > frontend/postcss.config.js << 'JS'
export default {
  plugins: { tailwindcss: {}, autoprefixer: {} },
};
JS

cat > frontend/src/main.tsx << 'TS'
import React from 'react'
import { createRoot } from 'react-dom/client'
import App from './app/pages/App'
import './assets/tailwind.css'

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)
TS

cat > frontend/src/assets/tailwind.css << 'CSS'
@tailwind base;
@tailwind components;
@tailwind utilities;
CSS

cat > frontend/src/app/pages/App.tsx << 'TSX'
import React from 'react'

export default function App() {
  return (
    <div className="min-h-screen bg-gray-50 text-gray-900">
      <header className="px-6 py-4 shadow-sm bg-white">
        <h1 className="text-xl font-semibold">Rial Portal</h1>
        <p className="text-sm text-gray-600">Multi-tenant FINTRAC compliance portal</p>
      </header>
      <main className="p-6 space-y-6">
        <section className="grid md:grid-cols-2 gap-4">
          <div className="rounded-2xl p-4 bg-white shadow">
            <h2 className="font-semibold mb-2">Health (API)</h2>
            <pre id="health" className="text-sm bg-gray-100 p-3 rounded">Click the button…</pre>
            <button
              className="mt-3 inline-flex items-center px-3 py-2 rounded-lg bg-black text-white"
              onClick={async ()=>{
                const res = await fetch('/api/v1/health', { headers: { 'X-Company-ID': '1' } })
                const data = await res.json()
                ;(document.getElementById('health') as HTMLElement).textContent = JSON.stringify(data, null, 2)
              }}
            >Check health</button>
          </div>
          <div className="rounded-2xl p-4 bg-white shadow">
            <h2 className="font-semibold mb-2">CodeSets (example)</h2>
            <code className="text-xs">GET /api/v1/codesets/currency/values</code>
          </div>
        </section>
      </main>
    </div>
  )
}
TSX

cat > frontend/tsconfig.json << 'JSON'
{
  "compilerOptions": {
    "target": "ES2020",
    "useDefineForClassFields": true,
    "lib": ["ES2020", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "skipLibCheck": true,
    "jsx": "react-jsx",
    "moduleResolution": "Bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "noEmit": true,
    "strict": true
  },
  "include": ["src"]
}
JSON

cat > frontend/vite.config.ts << 'TS'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
export default defineConfig({
  plugins: [react()],
  server: { proxy: { '/api': { target: 'http://localhost:8000', changeOrigin: true } } }
})
TS

cat > frontend/Dockerfile << 'DOCK'
FROM node:20-alpine
WORKDIR /app
COPY package.json package-lock.json* yarn.lock* pnpm-lock.yaml* ./
RUN npm install --no-audit --no-fund || yarn || true
COPY . .
RUN npm run build || true
EXPOSE 5173
CMD ["npm","run","dev"]
DOCK

# ---------------- compose & helpers ----------------
cat > deploy/docker-compose.yml << 'YML'
services:
  db:
    image: postgres:16
    environment:
      POSTGRES_DB: rial
      POSTGRES_USER: rial
      POSTGRES_PASSWORD: rialpass
    volumes:
      - dbdata:/var/lib/postgresql/data
    ports: ["5432:5432"]

  redis:
    image: redis:7-alpine
    ports: ["6379:6379"]

  backend:
    build: ../backend
    command: gunicorn -b 0.0.0.0:8000 rial_core.wsgi:application
    environment:
      - DEBUG=1
    volumes:
      - ../backend:/app
    depends_on: [db]
    ports: ["8000:8000"]

  frontend:
    build: ../frontend
    volumes:
      - ../frontend:/app
    depends_on: [backend]
    ports: ["5173:5173"]

volumes:
  dbdata:
YML

cat > .env.example << 'ENV'
# Copy this to backend/.env after first run
ENV

cat > README.md << 'MD'
# Rial – Repo Scaffolding

## Quick start
```bash
chmod +x bootstrap.sh
./bootstrap.sh rial
cd rial
python -m venv .venv && source .venv/bin/activate
pip install -r backend/requirements.txt
cp backend/.env.example backend/.env
python backend/manage.py migrate
python backend/manage.py createsuperuser
cd deploy && docker compose up --build
```

Backend API: http://localhost:8000/api/docs/  
Frontend dev: http://localhost:5173/

### Company bootstrap
```sql
INSERT INTO public.apps_tenants_company (id, name, is_active, created_at) VALUES (1,'Demo Co',true, NOW());
```
Or via Django admin.

### Notes
- All API requests must include `X-Company-ID: <company_id>`.
- CodeSets endpoint example: `/api/v1/codesets/<key>/values`.
MD

say "Done! ✨  Next: create venv, install requirements, migrate, and run compose."
