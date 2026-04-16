@echo off
start cmd /k "D: && cd english && npm run dev:api"
timeout /t 3
start cmd /k "D: && cd english && npm run dev:web"
timeout /t 2
start http://localhost:5173