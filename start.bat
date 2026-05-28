@echo off
echo Starting Stockk Backend and Frontend...

:: Start the backend in a new window
start "Stockk Backend" cmd /k "cd backend && call ..\venv\Scripts\activate.bat && uvicorn main:app --host 127.0.0.1 --port 8001 --reload"

:: Start the frontend in a new window
start "Stockk Frontend" cmd /k "npm run dev"

echo Both services have been started in separate windows.
