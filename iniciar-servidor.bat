@echo off
rem ============================================================================
rem  NVR Monitor HIC - Arranque del servidor (PC de produccion)
rem
rem  - Arranca con "node server.js" (no con nodemon, que es para desarrollo).
rem  - Si el servidor se cae por cualquier motivo, se vuelve a levantar solo a
rem    los 10 segundos.
rem  - Todo lo que el servidor escribe en consola, incluidos los errores, queda
rem    guardado en logs\servidor.log (la ventana es invisible).
rem  - Si el servidor ya esta corriendo (puerto 3000 ocupado), no arranca otro.
rem
rem  Reiniciar (ej. despues de git pull):  taskkill /F /IM node.exe
rem      -> este mismo archivo lo vuelve a levantar a los 10 s con lo nuevo.
rem  Detener del todo (sin que se reinicie solo): crear un archivo llamado
rem  detener.flag en esta carpeta y luego ejecutar taskkill /F /IM node.exe
rem ============================================================================

cd /d "C:\PROYECTO MONITOREO NVR\BACKEND"
if not exist logs mkdir logs
if exist detener.flag del detener.flag

netstat -ano | findstr /r /c:":3000 .*LISTENING" >nul
if %errorlevel%==0 (
  echo [%date% %time%] Ya hay un servidor corriendo en el puerto 3000. No se arranca otro. >> logs\servidor.log
  exit /b
)

:inicio
echo. >> logs\servidor.log
echo [%date% %time%] ===== Iniciando servidor ===== >> logs\servidor.log
node server.js >> logs\servidor.log 2>&1

if exist detener.flag (
  del detener.flag
  echo [%date% %time%] Servidor detenido a proposito. >> logs\servidor.log
  exit /b
)

echo [%date% %time%] El servidor se detuvo. Se reinicia en 10 segundos. >> logs\servidor.log
timeout /t 10 /nobreak >nul
goto inicio