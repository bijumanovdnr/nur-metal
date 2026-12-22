@echo off
setlocal
cd /d "%~dp0"
where py >nul 2>nul
if errorlevel 1 (
 echo Python topilmadi. Python 3.11 yoki yangiroq versiyani py launcher bilan o'rnating.
 pause
 exit /b 1
)
py -3 -c "import sys; sys.exit(sys.version_info[:2] < (3,11))"
if errorlevel 1 (
 echo Python 3.11 yoki yangiroq versiya talab qilinadi.
 pause
 exit /b 1
)
if not exist ".venv\Scripts\python.exe" py -3 -m venv .venv
if errorlevel 1 goto fail
if not exist ".venv\ready" (
 .venv\Scripts\python.exe -m pip install -r requirements.txt
 if errorlevel 1 goto fail
 echo OK>.venv\ready
)
.venv\Scripts\python.exe start.py
if errorlevel 1 goto fail
exit /b 0
:fail
echo Ishga tushmadi. Internet, Python va yuqoridagi xabarni tekshiring.
pause
exit /b 1
