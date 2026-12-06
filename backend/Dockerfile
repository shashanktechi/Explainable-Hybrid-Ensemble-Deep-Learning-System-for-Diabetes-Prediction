FROM python:3.10-slim

# Set working directory
WORKDIR /app

# OpenMP runtime required by LightGBM / XGBoost
RUN apt-get update \
    && apt-get install -y --no-install-recommends libgomp1 \
    && rm -rf /var/lib/apt/lists/*

# Copy project files
COPY alembic.ini alembic.ini
COPY backend/ backend/
COPY database/ database/
COPY ml/ ml/
COPY .env.example .env.example

# Ensure LF line endings and executable permissions on entrypoint
RUN sed -i 's/\r$//' /app/backend/entrypoint.sh \
    && chmod +x /app/backend/entrypoint.sh

# Set PYTHONPATH so imports work from repo root
ENV PYTHONPATH=/app

# Install dependencies
RUN pip install --no-cache-dir -r backend/requirements.txt -r ml/requirements.txt

# Expose port (Render sets $PORT at runtime)
EXPOSE 8000

# Wait for DB, run migrations, and launch Uvicorn
CMD ["/app/backend/entrypoint.sh"]
