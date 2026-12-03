@echo off
REM Avvia Differenziamo sul PC: apri http://localhost:8000 nel browser.
REM Per provarla dal telefono (stessa rete Wi-Fi) usa l indirizzo IPv4 del PC, es. http://192.168.1.20:8000
cd /d "%~dp0"
echo.
echo  Differenziamo in esecuzione su http://localhost:8000
echo  Indirizzi del PC per il telefono:
ipconfig | findstr /i "IPv4"
echo  Chiudi questa finestra per fermarla.
echo.
start "" http://localhost:8000
python -m http.server 8000 --directory public --bind 0.0.0.0
pause
