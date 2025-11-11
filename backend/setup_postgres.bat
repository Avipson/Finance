@echo off
echo Installing PostgreSQL...
@REM Download PostgreSQL installer
curl -o postgresql-installer.exe https://get.enterprisedb.com/postgresql/postgresql-14.10-1-windows-x64.exe

@REM Install PostgreSQL silently with default options
postgresql-installer.exe --unattendedmodeui minimal --mode unattended --superpassword "your_secure_password" --serverport 5432

@REM Wait for installation
timeout /t 30

@REM Create database
"C:\Program Files\PostgreSQL\14\bin\createdb.exe" -U postgres finance

echo PostgreSQL installation completed!
echo Database 'finance' created!

@REM Clean up
del postgresql-installer.exe