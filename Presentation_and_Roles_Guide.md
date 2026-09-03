# 📘 Complete Presentation & Team Roles Guide

This document is your master cheat sheet for the review. It covers exactly what is required for your PPT, details the exact roles of your team members, breaks down how to explain the alternative tech stack (Flask/HTML/HuggingFace) compared to your actual stack, and gives a file-by-file walkthrough.

---

## 🎯 1. Problem & Solution (Slide 1)
*   **The Problem:** Cataracts cause over 50% of global blindness. In rural or low-income areas, access to slit-lamp equipment and expert ophthalmologists is rare. By the time patients get help, it is often too late.
*   **The Solution:** An automated, AI-powered screening tool. Users can take a macro photo of an eye using a smartphone. Our Hybrid Deep Learning model instantly analyzes the image, mitigates lighting/glare issues natively, and provides a clinical-grade diagnosis of Normal vs. Cataract.

---

## 🏗️ 2. Architecture & Tech Stack (Slide 2)

***(Note on Alternate Stack vs Current Stack)**: If reviewers ask why your teammate mentioned Flask/HTML and you have FastAPI/React, explain:*
> *"We initially prototyped the application using **Flask, raw HTML/CSS, Supabase (for database), and HuggingFace Spaces (for cloud deployment)** to prove the concept quickly. However, to achieve clinical-grade speed, better UI interactions, and robust local deployment capabilities for hospitals, we upgraded the final production stack to **FastAPI, React.js, and Docker**."*

### Final High-Level Design:
1.  **Frontend (UI):** Built with **React + Vite + Tailwind CSS**. This ensures a fast, Single Page Application (SPA) without reloading the page. 
2.  **Backend (API):** Built with **FastAPI (Python)** instead of Flask. *Why?* Because FastAPI is natively asynchronous, meaning it handles heavy image uploads much faster than Flask.
3.  **Model Inference:** PyTorch.
4.  **Deployment:** **Docker & Docker Compose**. *Why?* Instead of relying on a cloud provider like HuggingFace, Docker allows the app to run completely offline on a local hospital computer, ensuring patient data privacy (HIPAA compliance).

---

## 👥 3. Team Roles & Contributions (Slide 3 - Mandatory)

*(Add one slide for EACH member in your PPT)*

### 👩‍💻 Anusha: Frontend & User Experience
*   **Core Role:** Designed and built the visual interface.
*   **Contributions:**
    *   Transitioned the prototype from raw HTML/CSS to a scalable **React** architecture.
    *   Designed the **Workflow & User Interaction** (Drag-and-drop file upload, live camera integration).
    *   Managed **Frontend–Backend Communication** using HTTP requests (`axios`) to securely send images to the backend API and parse the incoming diagnosis.

### 🧠 Shasank: AI & Core Logic
*   **Core Role:** The Brains behind the AI.
*   **Contributions:**
    *   Designed the **Hybrid Model Architecture**, fusing **ResNet50** (for deep textures) and **EfficientNetB0** (for edge details).
    *   Handled the heavy logic of **Model Training & Fine-tuning** (using concepts like Dropout to prevent overfitting).
    *   Executed **Performance Optimization**, introducing CLAHE and Ben's Preprocessing to negate camera flash/glare.

### ⚙️ Vamsi: Backend & Systems Deployment
*   **Core Role:** Connecting the AI to the outside world.
*   **Contributions:**
    *   Built the robust **FastAPI backend** (upgraded from initial Flask prototype).
    *   Developed the `/predict` and `/report` API endpoints.
    *   Managed **Deployment**: Wrote the `Dockerfile` and `docker-compose.yml` to package both the frontend and backend so they run seamlessly anywhere without configuration.

### 📊 Vinay: Data Engineering & Quality Assurance
*   **Core Role:** The foundation of the AI's knowledge and project integrity.
*   **Contributions:**
    *   Led **Data Collection & Preprocessing**, securing a medically accurate, perfectly balanced dataset (6,000+ images).
    *   Managed the critical Train/Validation/Test splitting strategy to ensure no data leakage.
    *   Led **Model Testing & Evaluation** (generating the Confusion Matrix and ROC curves showing 98.34% accuracy) and authored the **Complete Documentation**.

---

## 💻 4. Live Demo Flow & Error Handling (Slide 4)

*Be ready to show this live!*
1.  **Start:** Show the homepage. Mention Anusha's UI design.
2.  **Upload:** Upload a Clear Normal Eye, then a Cataract Eye.
3.  **The Logic (Shasank & Vamsi):** Explain what is happening under the hood (FastAPI is receiving it, OpenCV is cropping the eye, CLAHE is fixing the light, the Hybrid model is making a prediction).
4.  **Error Handling Demo:** 
    *   *Try uploading a picture with multiple faces or no face.* 
    *   *Explain:* "Our backend immediately catches this. If it detects multiple faces, it returns an error instead of crashing. This guarantees the AI only grades a single, valid eye."

---

## 🚀 5. Future Scope (Slide 5)
1.  **Multiple Disease Detection:** Expanding the classifier to detect Glaucoma and Diabetic Retinopathy.
2.  **Mobile Edge-Computing:** Converting the model to TensorFlow Lite / PyTorch Mobile to run the AI directly on Android devices without needing a laptop or backend.
3.  **Telemedicine Integration:** Using a secure database (like Supabase/PostgreSQL) to store patient histories mapped to hospital records.

---

## 📂 6. Codebase & Folder Structure Explanation

*If the reviewers ask: "Show me the code, how is it structured?" Use this guide to explain the files confidently.*

### 1. `jupyter_notebooks/` & `python_scripts/` *(Domain: Shasank & Vinay)*
*   **What it is:** This is where the R&D happened.
*   **`new_cataract_clahe_hybrid.ipynb`**: The master training script. This script loads Vinay's dataset, defines Shasank's Custom PyTorch Hybrid Model, runs the training loop for 50 epochs, and outputs the `.pth` weight file.
*   **`calculate_test_accuracy.py`**: The script Vinay used to evaluate the model on the unseen test set, giving us the 98.34% accuracy matrix.

### 2. `web_app/backend/` *(Domain: Vamsi)*
*   **What it is:** The engine room.
*   **`main.py`**: The API Server. It creates the FastAPI app and opens endpoints (`/predict`). It listens for requests from the frontend.
*   **`inference.py`**: The bridge between Vamsi and Shasank. It loads the `.pth` model, uses Haar Cascades to find the crop the eye, applies CLAHE, and runs the PyTorch prediction.
*   **`Dockerfile`**: The blueprint telling Docker how to install Python and necessary libraries to run the backend in an isolated container.

### 3. `web_app/frontend/` *(Domain: Anusha)*
*   **What it is:** The visual interface.
*   **`package.json`**: Lists all tools used (React, Tailwind, Framer Motion for animations).
*   **`src/pages/Analyzer.jsx`**: The main interaction hub. Contains the drag-and-drop zone, the camera access logic, and the `axios.post` call that sends the image to Vamsi's backend.
*   **`Dockerfile` & `nginx.conf`**: The frontend deployment instructions. Nginx is a lightning-fast web server used to deliver Anusha's React pages to the browser.

### 4. Root Level *(Domain: Vamsi & Team)*
*   **`docker-compose.yml`**: The master switch. With one command (`docker-compose up --build`), it orchestrates building Vamsi's backend container and Anusha's frontend container, linking them together on a private network.
