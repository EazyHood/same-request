@echo off
setlocal
title Same Request - Pruebas de permisos
set "NODE_EXE=%ProgramFiles%\nodejs\node.exe"
if not exist "%~dp0iniciar.mjs" goto extraer
if not exist "%~dp0inventario.json" goto extraer
if not exist "%~dp0same-request.html" goto extraer
if not exist "%NODE_EXE%" goto falta
if /i "%~1"=="/prueba" goto prueba
if /i "%~1"=="/manual" goto manual
if not "%~1"=="" goto uso
"%NODE_EXE%" "%~dp0iniciar.mjs"
if errorlevel 1 goto aviso
exit /b 0
:manual
"%NODE_EXE%" "%~dp0iniciar.mjs"
exit /b %errorlevel%
:prueba
"%NODE_EXE%" "%~dp0iniciar.mjs" --prueba
exit /b %errorlevel%
:extraer
echo Extrae el ZIP completo a una carpeta. Vuelve a abrir INICIAR.cmd.
if /i "%~1"=="/prueba" exit /b 1
if /i "%~1"=="/manual" exit /b 1
goto aviso
:falta
echo Necesitas Node.js 22.16 LTS o 24 LTS en Archivos de programa.
echo Si ya lo tienes en otra carpeta, abre una terminal aqui y ejecuta node iniciar.mjs
if /i "%~1"=="/prueba" exit /b 1
if /i "%~1"=="/manual" exit /b 1
goto aviso
:uso
echo Uso de INICIAR.cmd con opciones /prueba o /manual
exit /b 2
:aviso
echo Pulsa una tecla para cerrar.
pause >nul
exit /b 1
