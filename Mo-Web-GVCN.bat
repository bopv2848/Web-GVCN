@echo off
setlocal
if /i "%~1"=="--wait-open" goto :WaitAndOpen

title Web-GVCN - Localhost Server (Port 3000)
cd /d "%~dp0"

echo ========================================================
echo    KHOI DONG DU AN WEB-GVCN (LOCALHOST:3000)
echo ========================================================
echo.

:: 1. Kiem tra Node.js / npm
where npm >nul 2>&1
if errorlevel 1 (
    echo [X] Khong tim thay Node.js / npm tren may tinh.
    echo [i] Vui long cai dat Node.js tai: https://nodejs.org/
    echo.
    pause
    exit /b 1
)

:: 2. Kiem tra tep cau hinh .env.local va khoa ket noi Supabase
if not exist ".env.local" (
    echo [X] THIEU TEP CAU HINH: Khong tim thay ".env.local" trong thu muc du an!
    echo [i] Neu chay tiep, trang web se bi trang hoac khong ket noi duoc co so du lieu.
    echo [i] Huong dan khac phuc:
    echo     1. Sao chep tep ".env.example" thanh ".env.local"
    echo     2. Dien dung VITE_SUPABASE_URL va VITE_SUPABASE_ANON_KEY cua du an
    echo     3. Chay lai Web-GVCN
    echo.
    pause
    exit /b 1
)

set "ENV_URL="
set "ENV_ANON_KEY="
set "ENV_LEAK_SERVICE="
for /f "usebackq eol=# tokens=1,* delims==" %%A in (".env.local") do (
    if /i "%%A"=="VITE_SUPABASE_URL" set "ENV_URL=%%B"
    if /i "%%A"=="VITE_SUPABASE_ANON_KEY" set "ENV_ANON_KEY=%%B"
    if /i "%%A"=="VITE_SUPABASE_SERVICE_ROLE_KEY" set "ENV_LEAK_SERVICE=1"
)

set "ENV_INVALID=0"
if not defined ENV_URL (
    echo [X] Thieu gia tri VITE_SUPABASE_URL trong ".env.local".
    set "ENV_INVALID=1"
) else (
    echo %ENV_URL% | findstr /i "your-project-id" >nul 2>&1
    if not errorlevel 1 (
        echo [X] VITE_SUPABASE_URL trong ".env.local" van dang la gia tri mau.
        set "ENV_INVALID=1"
    )
)

if not defined ENV_ANON_KEY (
    echo [X] Thieu gia tri VITE_SUPABASE_ANON_KEY trong ".env.local".
    set "ENV_INVALID=1"
) else (
    echo %ENV_ANON_KEY% | findstr /i "your-anon" >nul 2>&1
    if not errorlevel 1 (
        echo [X] VITE_SUPABASE_ANON_KEY trong ".env.local" van dang la gia tri mau.
        set "ENV_INVALID=1"
    )
)

if "%ENV_INVALID%"=="1" (
    echo.
    echo [i] Vui long mo tep ".env.local" va cap nhat du 2 khoa ket noi Supabase truoc khi chay.
    echo.
    pause
    exit /b 1
)

if defined ENV_LEAK_SERVICE (
    echo [WARN] Canh bao bao mat: Khong nen dat tien to VITE_ cho SERVICE_ROLE_KEY!
)

echo [OK] Da xac nhan tep .env.local va khoa ket noi Supabase.

:: 3. Kiem tra thu muc thu vien node_modules
if not exist "node_modules" (
    echo [i] Chua co thu muc node_modules. Dang tu dong cai dat thu vien...
    call npm install
    if errorlevel 1 (
        echo [X] Cai dat thu vien that bai. Vui long kiem tra ket noi mang.
        pause
        exit /b 1
    )
)

:: 4. Neu chi kiem tra moi truong (--check-only) thi dung tai day
if /i "%~1"=="--check-only" goto :CheckOnly

:: 5. Kiem tra xem cong 3000 da chay san chua (tranh chay trung 2 server)
netstat -ano | findstr /r /c:":3000 .*LISTENING" >nul 2>&1
if %errorlevel% equ 0 (
    echo [OK] May chu Web-GVCN dang chay san tai http://localhost:3000/
    echo [i] Dang mo cua so ung dung Web-GVCN...
    call :OpenApp
    timeout /t 2 /nobreak >nul
    exit /b 0
)

:: 5. Khoi chay tien trinh cho cong 3000 san sang de mo cua so App Mode
echo [...] Dang khoi dong may chu Vite, cua so ung dung se tu dong mo...
echo [i] DE TAT MAY CHU: Chi can bam nut X dong cua so nay hoac nhan Ctrl+C.
echo.

start "" /min cmd /c ""%~f0" --wait-open"

:: 6. Khoi chay Vite dev server
call npm run dev

if errorlevel 1 (
    echo.
    echo [X] May chu dung dot ngot do co loi. Vui long xem thong bao o tren.
    pause
)
exit /b 0

:CheckOnly
call :FindBrowser
if defined APP_BROWSER (
    echo [OK] Trinh duyet App Mode: %APP_BROWSER%
) else (
    echo [i] Khong thay Chrome/Edge, se dung trinh duyet mac dinh.
)
exit /b 0

:WaitAndOpen
set /a COUNT=0
:WaitLoop
set /a COUNT+=1
netstat -ano | findstr /r /c:":3000 .*LISTENING" >nul 2>&1
if %errorlevel% equ 0 (
    call :OpenApp
    exit /b 0
)
if %COUNT% geq 30 exit /b 0
ping -n 2 127.0.0.1 >nul
goto :WaitLoop

:OpenApp
call :FindBrowser
if defined APP_BROWSER (
    start "" "%APP_BROWSER%" --app="http://localhost:3000/"
) else (
    start "" "http://localhost:3000/"
)
exit /b 0

:FindBrowser
set "APP_BROWSER="
if exist "%ProgramFiles%\Google\Chrome\Application\chrome.exe" (
    set "APP_BROWSER=%ProgramFiles%\Google\Chrome\Application\chrome.exe"
) else if exist "%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe" (
    set "APP_BROWSER=%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe"
) else if exist "%LOCALAPPDATA%\Google\Chrome\Application\chrome.exe" (
    set "APP_BROWSER=%LOCALAPPDATA%\Google\Chrome\Application\chrome.exe"
) else if exist "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" (
    set "APP_BROWSER=%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe"
) else if exist "%ProgramFiles%\Microsoft\Edge\Application\msedge.exe" (
    set "APP_BROWSER=%ProgramFiles%\Microsoft\Edge\Application\msedge.exe"
)
exit /b 0
