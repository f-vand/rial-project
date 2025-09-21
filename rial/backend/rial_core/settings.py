from pathlib import Path
import os
import environ
from datetime import timedelta
from corsheaders.defaults import default_headers

# --------------------------------------------------------------------------------------
# Paths & env
# --------------------------------------------------------------------------------------
BASE_DIR = Path(__file__).resolve().parent.parent  # points to rial/backend

env = environ.Env(
    DEBUG=(bool, False),
    SECRET_KEY=(str, "changeme"),
    ALLOWED_HOSTS=(list, ["*"]),
    DB_NAME=(str, "rial"),
    DB_USER=(str, "rial"),
    DB_PASSWORD=(str, "rialpass"),
    DB_HOST=(str, "db"),
    DB_PORT=(int, 5432),
    REDIS_URL=(str, "redis://redis:6379/0"),
    FRONTEND_URL=(str, "http://localhost:5173"),
    DEV_COMPANY_ID=(int, 1),
)

# Read .env from backend/.env then project root .env (rial/.env)
for candidate in (BASE_DIR / ".env", BASE_DIR.parent / ".env"):
    if candidate.exists():
        environ.Env.read_env(candidate)
        break

SECRET_KEY = env("SECRET_KEY")
DEBUG = env("DEBUG")
ALLOWED_HOSTS = env.list("ALLOWED_HOSTS", default=["*"])

# --------------------------------------------------------------------------------------
# Core project config
# --------------------------------------------------------------------------------------
AUTH_USER_MODEL = "accounts.User"

# Tenant scoping header (Django maps 'X-Company-ID' -> META['HTTP_X_COMPANY_ID'])
COMPANY_HEADER_KEY = "HTTP_X_COMPANY_ID"
DEV_COMPANY_ID = env.int("DEV_COMPANY_ID", default=1)

# --------------------------------------------------------------------------------------
# Installed apps
# --------------------------------------------------------------------------------------
INSTALLED_APPS = [
    # Django
    "django.contrib.admin",
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",

    # Third-party
    "rest_framework",
    "corsheaders",
    "drf_spectacular",

    # Auth / social auth (JWT mode for dj-rest-auth)
    "django.contrib.sites",
    "allauth",
    "allauth.account",
    "allauth.socialaccount",
    "allauth.socialaccount.providers.google",
    "allauth.socialaccount.providers.microsoft",
    "allauth.socialaccount.providers.facebook",
    "dj_rest_auth",
    "dj_rest_auth.registration",

    # Rial apps
    "apps.accounts",
    "apps.tenants",
    "apps.codesets",
    "apps.audit",
    "apps.api",
    # Add "apps.billing" once models and migrations are in place
    "apps.billing",
]

SITE_ID = 1

# --------------------------------------------------------------------------------------
# Authentication / allauth / dj-rest-auth (JWT only)
# --------------------------------------------------------------------------------------
AUTHENTICATION_BACKENDS = [
    "django.contrib.auth.backends.ModelBackend",                 # Django admin / perms
    "allauth.account.auth_backends.AuthenticationBackend",       # allauth social/email
]

# allauth
ACCOUNT_EMAIL_VERIFICATION = "optional"
# Login identifiers you allow
ACCOUNT_LOGIN_METHODS = {"email"}           # or {"email", "username"} if you want both

# Signup form fields and which are required (asterisk means required)
ACCOUNT_SIGNUP_FIELDS = ["email*", "password1*", "password2*"]   # add "username*" if you collect it

# dj-rest-auth: JWT (no authtoken app needed)
REST_AUTH = {
    "USE_JWT": True,      # turn on JWT mode
    "TOKEN_MODEL": None,  # disable DRF authtoken model entirely
}

# SimpleJWT (optional overrides; defaults are fine)
SIMPLE_JWT = {
    "ACCESS_TOKEN_LIFETIME": timedelta(minutes=30),
    "REFRESH_TOKEN_LIFETIME": timedelta(days=7),
}

# Dev email backend (use real SMTP in prod)
EMAIL_BACKEND = "django.core.mail.backends.console.EmailBackend"
DEFAULT_FROM_EMAIL = "noreply@localhost"

# --------------------------------------------------------------------------------------
# Middleware
# --------------------------------------------------------------------------------------
MIDDLEWARE = [
    "corsheaders.middleware.CorsMiddleware",
    "django.middleware.security.SecurityMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "allauth.account.middleware.AccountMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",

    # Tenant scoping (whitelists /api/public, /api/auth, /api/health, webhooks, etc.)
    "apps.tenants.middleware.CompanyScopeMiddleware",
]

# --------------------------------------------------------------------------------------
# URLs / WSGI
# --------------------------------------------------------------------------------------
ROOT_URLCONF = "rial_core.urls"

TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "DIRS": [],
        "APP_DIRS": True,
        "OPTIONS": {
            "context_processors": [
                "django.template.context_processors.debug",
                "django.template.context_processors.request",
                "django.contrib.auth.context_processors.auth",
                "django.contrib.messages.context_processors.messages",
            ]
        },
    }
]

WSGI_APPLICATION = "rial_core.wsgi.application"

# --------------------------------------------------------------------------------------
# Database
# --------------------------------------------------------------------------------------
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

# --------------------------------------------------------------------------------------
# Passwords / i18n / tz
# --------------------------------------------------------------------------------------
AUTH_PASSWORD_VALIDATORS = [
    {"NAME": "django.contrib.auth.password_validation.UserAttributeSimilarityValidator"},
    {"NAME": "django.contrib.auth.password_validation.MinimumLengthValidator"},
]

LANGUAGE_CODE = "en-ca"
TIME_ZONE = "America/Toronto"
USE_I18N = True
USE_TZ = True

# --------------------------------------------------------------------------------------
# Static & media
# --------------------------------------------------------------------------------------
STATIC_URL = "/static/"
STATIC_ROOT = BASE_DIR / "static"

MEDIA_URL = "/media/"
MEDIA_ROOT = BASE_DIR / "media"

DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"

# --------------------------------------------------------------------------------------
# DRF / Spectacular
# --------------------------------------------------------------------------------------
REST_FRAMEWORK = {
    "DEFAULT_SCHEMA_CLASS": "drf_spectacular.openapi.AutoSchema",
    "DEFAULT_AUTHENTICATION_CLASSES": (
        "rest_framework_simplejwt.authentication.JWTAuthentication",
    ),
}

SPECTACULAR_SETTINGS = {
    "TITLE": "Rial API",
    "VERSION": "1.0.0",
}

# --------------------------------------------------------------------------------------
# CORS/CSRF (Vite dev on 5173)
# --------------------------------------------------------------------------------------
CORS_ALLOW_ALL_ORIGINS = False
CORS_ALLOWED_ORIGINS = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
]
CSRF_TRUSTED_ORIGINS = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
]

# --------------------------------------------------------------------------------------
# Third-party / misc
# --------------------------------------------------------------------------------------
REDIS_URL = env("REDIS_URL")
FRONTEND_URL = env("FRONTEND_URL")


# --------------------------------------------------------------------------------------
# CORS
# --------------------------------------------------------------------------------------
CORS_ALLOW_ALL_ORIGINS = False
CORS_ALLOWED_ORIGINS = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
]

# Add custom headers that the browser can send cross-origin
CORS_ALLOW_HEADERS = list(default_headers) + [
    "x-company-id",
    "authorization",   # usually in defaults, but explicit doesn’t hurt
    "content-type",
]

