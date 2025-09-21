# Backend
Start-Process powershell -ArgumentList @(
  "-NoExit",
  "-Command",
  "cd .\rial\deploy; docker compose up -d db; cd ..; .\.venv\Scripts\Activate.ps1; python backend\manage.py runserver 0.0.0.0:8000"
)

# Frontend
Start-Process powershell -ArgumentList @(
  "-NoExit",
  "-Command",
  "cd .\rial\frontend; npm run dev"
)
