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
