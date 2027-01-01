@echo off
chcp 65001 >nul
echo.
echo  ❄️  正在啟動北海道 8日遊行程網站...
echo  🌐  開啟網址：http://localhost:8080
echo  💡  按 Ctrl + C 可關閉伺服器
echo.
cd /d "%~dp0"
start "" "http://localhost:8080"
python -m http.server 8080
pause
