@echo off
cd /d "D:\blogs\elzaeem supermarket\market-alzaeem\apps\web"

echo Starting WS server...
start /B cmd /c "npx tsx server/ws-server.ts" > ws-server.log 2>&1

echo Starting Next.js...
start /B cmd /c "npx next dev -p 3000" > next-dev.log 2>&1

echo Waiting for servers...
ping -n 10 127.0.0.1 > nul

echo Checking ports...
netstat -ano | findstr ":3001 "
netstat -ano | findstr ":3000 "

echo.
echo Servers should be running. Run tests in another terminal.
echo Use: npx tsx scripts/test-realtime.mjs
echo.
cmd /k
