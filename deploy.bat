@echo off
echo.
echo ╔══════════════════════════════════════╗
echo ║           SSESMT Deploy Tool         ║
echo ║      Servidor: app.ssesmt.com.br     ║
echo ╚══════════════════════════════════════╝
echo.

if "%1"=="" (
    echo Executando menu interativo...
    node deploy-local.js
) else (
    echo Executando comando: %1
    node deploy-local.js %*
)

echo.
echo Pressione qualquer tecla para continuar...
pause >nul
