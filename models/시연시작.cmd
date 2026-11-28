@echo off
setlocal DisableDelayedExpansion
set "SB03_MATLAB=%ProgramFiles%\MATLAB\R2024b\bin\matlab.exe"
if exist "%SB03_MATLAB%" goto launch
where /q matlab.exe
if errorlevel 1 (
 echo MATLAB with Simulink is required.
 pause
 exit /b 1
)
set "SB03_MATLAB=matlab.exe"
:launch
start "" "%SB03_MATLAB%" -sd "%~dp0." -r "sb03_live;"
