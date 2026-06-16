@echo off
set JWT_ACCESS_SECRET=change-me-to-a-random-secret-at-least-32-characters-long
set WS_PORT=3001
set NODE_ENV=development

start "WS-Server" /B cmd /c "npx tsx server/ws-server.ts"
echo WS Server started on port 3001

start "NextJS-Dev" /B cmd /c "npx next dev -p 3000"
echo Next.js dev server starting on port 3000

rem Wait for servers to start
ping -n 6 127.0.0.1 > nul
echo Checking ports...
netstat -ano | findstr ":3001 "
netstat -ano | findstr ":3000 "
