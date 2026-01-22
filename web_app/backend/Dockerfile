FROM python:3.9-slim

WORKDIR /app

# Install system dependencies for OpenCV and WeasyPrint
RUN apt-get update && apt-get install -y \
    libgl1 \
    libglib2.0-0 \
    libpango-1.0-0 \
    libpangoft2-1.0-0 \
    && rm -rf /var/lib/apt/lists/*

# Install Python dependencies
COPY requirements.txt .
RUN pip install --no-cache-dir --upgrade pip
# Install CPU-only PyTorch separately (Faster & Smaller)
RUN pip install --no-cache-dir --default-timeout=1000 torch==2.1.2 torchvision==0.16.2 --index-url https://download.pytorch.org/whl/cpu

# Install remaining dependencies
RUN pip install --no-cache-dir --default-timeout=1000 -r requirements.txt

# Copy backend code
COPY . .

# Copy the model
# Ensure the model file is present in the build context (same folder as Dockerfile)
# COPY hybridensemblemodel_clahe.pth . 
# Note: Since the user has the model in root, they might need to move it or use docker build context from root.
# For this setup, we assume the model is copied to "web_app/backend/" BEFORE build.

CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000", "--workers", "1"]
