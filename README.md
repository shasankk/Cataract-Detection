# 👁️ Enhanced Cataract Detection System

![Python](https://img.shields.io/badge/Python-3.9%2B-blue?style=for-the-badge&logo=python)
![React](https://img.shields.io/badge/Frontend-React-61DAFB?style=for-the-badge&logo=react)
![FastAPI](https://img.shields.io/badge/Backend-FastAPI-009688?style=for-the-badge&logo=fastapi)
![Docker](https://img.shields.io/badge/Deployment-Docker-2496ED?style=for-the-badge&logo=docker)
![License](https://img.shields.io/badge/License-MIT-green?style=for-the-badge)

A state-of-the-art **Hybrid Deep Learning Application** for detecting cataracts from eye images. Utilizing an ensemble of **ResNet50** and **EfficientNet**, this system achieves **98.34% accuracy**, providing clinical-grade screening accessible via a modern web interface.

---

## 🚀 Key Features

*   **Hybrid Ensemble Model**: Combines the strengths of **ResNet50** (texture analysis) and **EfficientNet** (efficiency & scale) for superior classification.
*   **Robust Eye Detection**:
    *   **Strict Alignment**: Filters out non-eye features (nose, brows).
    *   **Macro Fallback**: Intelligently handles extreme close-up shots where standard face detection fails.
    *   **False Positive Rejection**: Cross-validates "face" vs "eye" bounding boxes to prevent errors.
*   **Test-Time Augmentation (TTA)**: Performs multiple augmented inferences per image to ensure reliable confidence scores.
*   **Instant Analysis**: Returns detailed results (Cataract vs Normal + Confidence) in under 2 seconds.
*   **Privacy First**: All images are processed in-memory (RAM) and immediately discarded. No biometric data is stored.
*   **PDF Reports**: Generates downloadable, professional medical reports for patients.
*   **Modern UI/UX**: Fully responsive React-based interface with dark mode, 3D animations, and smooth transitions.

---

## 🛠️ Technology Stack

| Component | Technologies |
| :--- | :--- |
| **Frontend** | React, Vite, Tailwind CSS, Framer Motion, Axios |
| **Backend** | FastAPI, Uvicorn, Python 3.9+ |
| **AI/ML** | PyTorch, OpenCV (Haar Cascades), Scikit-learn, CLAHE Preprocessing |
| **DevOps** | Docker, Docker Compose, Nginx |

---

## 📊 Model Performance

Our model has been rigorously trained and validated on a balanced dataset of **7,000+ clinical images**.

### Accuracy & Loss
The model demonstrates rapid convergence and high stability, achieving **98.34% Test Accuracy**.

| Accuracy Curve | Loss Curve |
| :---: | :---: |
| ![Accuracy](assets/images/accuracy.png) | ![Loss](assets/images/loss.png) |

### Confusion Matrix & ROC
Minimal false negatives ensure high sensitivity, crucial for medical screening.

| Confusion Matrix | ROC Curve |
| :---: | :---: |
| ![Confusion Matrix](assets/images/Confusion_matrix.png) | ![ROC Curve](assets/images/roc.png) |

---

## ⚙️ Installation & Deployment

### Prerequisites
*   **Docker Desktop** (or Docker Engine + Compose)
*   **Git** (with **Git LFS** installed)

### 1. Clone the Repository
```bash
git clone git@github.com:shasankk/Cataract-Detection.git
cd Cataract-Detection
```

### 2. Pull Large Model Files
This is critical. Ensure `git lfs` pulled the `.pth` files.
```bash
git lfs pull
```

### 3. Run with Docker Compose
Build and launch the entire stack (Frontend + Backend).
```bash
docker-compose up --build -d
```
*   **Frontend**: `http://localhost:5173` (or your server IP)
*   **Backend API**: `http://localhost:8000/docs`

---

## 🖼️ User Interface

### Home Page
_Professional landing page with 3D interactions and clear value proposition._

### Analyzer Tool
_Real-time image upload/capture with instant bounding-box visualization and result prediction._

### PDF Reports
_Comprehensive downloadable reports with detection details and generated timestamps._

---

## 📂 Project Structure

```bash
Cataract-Detection/
├── assets/images/       # Documentation assets
├── models/              # PyTorch Model files (.pth)
├── web_app/
│   ├── backend/         # FastAPI Application
│   │   ├── inference.py     # Core AI Logic (Strict/Macro/TTA)
│   │   ├── main.py          # API Endpoints
│   │   └── Dockerfile       # Backend Container Config
│   └── frontend/        # React Application
│       ├── src/pages/       # UI Pages (Analyzer, Home, etc.)
│       └── Dockerfile       # Frontend Container Config
├── docker-compose.yml   # Orchestration file
├── deployment_guide.md  # Detailed Deployment Instructions
└── README.md            # Project Documentation
```

---

## 🤝 Contributing

Contributions are welcome! Please fork the repository and submit a pull request.

1.  Fork the Project
2.  Create your Feature Branch (`git checkout -b feature/AmazingFeature`)
3.  Commit your Changes (`git commit -m 'Add some AmazingFeature'`)
4.  Push to the Branch (`git push origin feature/AmazingFeature`)
5.  Open a Pull Request

---

## 📞 Contact

**Shasankk Tutika**
*   **GitHub**: [shasankk](https://github.com/shasankk)
*   **Email**: bhaskarshasanktutika@gmail.com
*   **LinkedIn**: [Bhaskar Shasank](https://www.linkedin.com/in/bhaskarshasank/)

---
© 2026 Cataract AI. Medical precision meeting robust technology.
