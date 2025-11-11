@echo off
echo Starting deployment process...

@REM Set environment variables
set ENV=production
set DATABASE_URL=postgresql://postgres:your_secure_password@localhost/finance
set JWT_SECRET_KEY=your-secure-production-key-change-this

@REM Install production dependencies
echo Installing backend dependencies...
pip install -r requirements.prod.txt

@REM Run database migrations (if any)
echo Running database migrations...
alembic upgrade head

@REM Start the production server with Gunicorn
echo Starting production server...
gunicorn -c gunicorn.conf.py main:app --bind 0.0.0.0:8000

echo Deployment completed!