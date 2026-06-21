@echo off
echo ===================================================
echo   StockSync: Git Repository Setup & Upload Tool
echo ===================================================
echo.

set GIT_PATH=C:\Users\pragy\.gemini\antigravity\scratch\git_portable\cmd\git.exe

:: Initialize Git repository if it hasn't been already
if not exist .git (
    echo [1/4] Initializing Git repository...
    "%GIT_PATH%" init -b main
) else (
    echo [*] Git repository already initialized.
)

:: Create a default .gitignore if not present
if not exist .gitignore (
    echo [2/4] Generating standard .gitignore...
    (
    echo # Python ignores
    echo __pycache__/
    echo *.pyc
    echo *.pyo
    echo *.pyd
    echo .venv/
    echo venv/
    echo env/
    echo .pytest_cache/
    echo backend/dev_db.db
    echo backend/test_db.db
    echo.
    echo # Node ignores
    echo node_modules/
    echo dist/
    echo .env
    echo .env.local
    echo .vscode/
    echo.
    echo # OS ignores
    echo Thumbs.db
    echo Ehthumbs.db
    echo Desktop.ini
    ) > .gitignore
)

:: Stage and commit all files
echo [3/4] Staging and committing codebase files...
"%GIT_PATH%" add .
"%GIT_PATH%" commit -m "Initial commit: Production-ready containerized Inventory & Order Management System"

:: Set up GitHub remote URL
echo [4/4] Configuring GitHub remote repository...
"%GIT_PATH%" remote remove origin >nul 2>&1
"%GIT_PATH%" remote add origin https://github.com/RUDRANSH-hub/stock-management.git

echo.
echo ===================================================
echo   Local Setup Complete!
echo ===================================================
echo.
echo Press any key to push the codebase to GitHub. 
echo Note: Git will open a browser window or prompt you for your GitHub credentials.
echo.
pause

"%GIT_PATH%" push -u origin main --force

if %ERRORLEVEL% equ 0 (
    echo.
    echo [SUCCESS] Code uploaded successfully to:
    echo https://github.com/RUDRANSH-hub/stock-management.git
) else (
    echo.
    echo [ERROR] Failed to push code to GitHub. 
    echo Please make sure you have write permissions to this repository.
)

echo.
pause
