FROM python:3.10-slim

# Set working directory
WORKDIR /app

# OpenMP runtime required by LightGBM / XGBoost
RUN apt-get update \
    && apt-get install -y --no-install-recommends libgomp1 \
    && rm -rf /var/lib/apt/lists/*

# Set PYTHONPATH so imports work from repo root
ENV PYTHONPATH=/app

# Install Python dependencies before copying app code for better layer caching
COPY backend/requirements.txt backend/requirements.txt
COPY ml/requirements.txt ml/requirements.txt
RUN pip install --no-cache-dir --default-timeout=120 --retries 5 -r backend/requirements.txt -r ml/requirements.txt

# Copy project files
COPY alembic.ini alembic.ini
COPY backend/ backend/
COPY database/ database/
COPY ml/ ml/
COPY .env.example .env.example

# Generate the real 3-class idpd-v1 ensemble artifact during image build so
# RealPredictor (USE_STUB_MODEL=false) always has a trained .joblib present.
RUN OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1 MKL_NUM_THREADS=1 LOKY_MAX_CPU_COUNT=1 \
    python -m ml.train \
      --csv database/idpd-i.csv \
      --label CLASS \
      --features age gender bmi hba1c \
      --feature-map '{"AGE":"age","Gender":"gender","BMI":"bmi","HbA1c":"hba1c"}' \
      --class-map '{"N":"Non-Diabetic","P":"Pre-Diabetic","Y":"Diabetic"}' \
      --resampling smote \
      --output /app/ml/saved_models/idpd-v1 \
      --seed 42

# Ensure LF line endings and executable permissions on entrypoint
RUN sed -i 's/\r$//' /app/backend/entrypoint.sh \
    && chmod +x /app/backend/entrypoint.sh

# Expose port (Render sets $PORT at runtime)
EXPOSE 8000

# Wait for DB, run migrations, and launch Uvicorn
CMD ["/app/backend/entrypoint.sh"]
