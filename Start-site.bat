@echo off
chcp 65001 >nul
cd /d "%~dp0"
py -3 -c "import sys" >nul 2>nul
if errorlevel 1 goto python
py -3 "%~dp0server.py" --open --ask-mail
goto done

:python
python -c "import sys" >nul 2>nul
if errorlevel 1 goto missing
python "%~dp0server.py" --open --ask-mail
goto done

:missing
echo Python 3 is required. Install it from https://www.python.org/downloads/windows/
pause
exit /b 1

:done
if errorlevel 1 pause
