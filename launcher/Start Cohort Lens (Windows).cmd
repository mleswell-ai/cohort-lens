@echo off
title Cohort Lens
rem Double-click to start Cohort Lens. The first run can install the free Ollama app and an AI model (it asks first).
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0setup\cohort-lens.ps1"
if errorlevel 1 pause
