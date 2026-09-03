---
title: Cataract Detection API
emoji: 👁️
colorFrom: blue
colorTo: cyan
sdk: docker
app_port: 7860
pinned: false
---

# Cataract Detection AI - Backend Service

High-precision clinical eye scan analysis service powered by PyTorch (Hybrid Ensemble: EfficientNet-B0 + ResNet50 + CLAHE).

## API Endpoints

- `GET /health` - Service health status
- `POST /predict` - Upload eye image file (`file`) for cataract detection & analysis
- `POST /report` - Generate downloadable clinical PDF report
- `GET /docs` - Interactive Swagger API documentation
