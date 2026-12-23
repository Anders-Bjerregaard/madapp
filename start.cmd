@echo off
rem Dobbeltklik for at proeve appen paa computeren. Luk vinduet for at stoppe.
cd /d "%~dp0"
start "" http://localhost:8080
node tools\server.mjs
pause
