@echo off
rem Genera la version .exe de Pasa la bomba (dist\pasa-la-bomba.exe) con doble clic.
rem Hace falta Node.js 22 o superior e internet (descarga el Node base del .exe la primera vez).
rem Sin acentos a proposito, para evitar problemas de codificacion en la consola de Windows.
title Empaquetar Pasa la bomba
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo.
  echo  Node.js no esta instalado. Descargalo gratis de https://nodejs.org ^(version LTS^)
  echo  y vuelve a ejecutar este archivo.
  echo.
  pause
  exit /b 1
)

if not exist node_modules\@yao-pkg (
  echo Instalando dependencias, solo la primera vez...
  call npm install
  if errorlevel 1 (
    echo  No se han podido instalar las dependencias. Revisa la conexion a internet.
    pause
    exit /b 1
  )
)

echo Generando el .exe. La primera vez tarda porque descarga el Node base...
call npm run empaquetar
if errorlevel 1 (
  echo.
  echo  No se ha podido generar el .exe. Revisa los mensajes de arriba
  echo  ^(lo habitual es no tener internet o tener una version de Node anterior a la 22^).
  pause
  exit /b 1
)

if not exist dist\pasa-la-bomba.exe (
  echo.
  echo  El empaquetado ha terminado pero no encuentro dist\pasa-la-bomba.exe. Mira la carpeta dist.
  pause
  exit /b 1
)

echo.
echo  ==============================================================
echo   Listo: dist\pasa-la-bomba.exe
echo   Copialo donde quieras y abrelo con doble clic: no hace falta
echo   instalar Node.js. Se abre el navegador y la ventana negra
echo   muestra la direccion que tienen que escribir los demas.
echo  ==============================================================
echo.
pause
