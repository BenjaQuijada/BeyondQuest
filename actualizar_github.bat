@echo off
chcp 65001 > nul
set /p msg="Ingresa el mensaje para el commit (ej: actualizacion de logo): "
if "%msg%"=="" set msg="Actualizacion general"

echo.
echo ========================================
echo Subiendo FRONTEND...
echo ========================================
cd beyondquest-frontend
git add .
git commit -m "%msg%"
git push
cd ..

echo.
echo ========================================
echo Subiendo BACKEND...
echo ========================================
cd beyondquest-backend
git add .
git commit -m "%msg%"
git push
cd ..

echo.
echo ========================================
echo Subiendo PROYECTO PRINCIPAL...
echo ========================================
git add .
git commit -m "%msg%"
git push

echo.
echo ========================================
echo !Todo ha sido subido a GitHub con exito!
echo ========================================
pause
