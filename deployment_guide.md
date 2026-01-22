# 🚀 Deployment & Git Guide

This guide covers how to upload your 'Cataract Detection' project to GitHub (including the large model) and deploy it to the cloud using Docker.

## Part 1: Uploading to GitHub (with Model)

Since your model file (`hybridensemblemodel_clahe.pth`) is **~130MB**, it exceeds GitHub's 100MB file limit. You **MUST** use **Git LFS (Large File Storage)**.

### 1. Initialize Git
Open your terminal in `d:/Cataract Detection/` and run:

```bash
git init
```

### 2. Setup Git LFS
Install Git LFS if you haven't (download from [git-lfs.github.com](https://git-lfs.github.com/)) and run:

```bash
git lfs install
git lfs track "*.pth"
```
This tells Git to handle `.pth` files efficiently.

### 3. Commit Files
Add your files (verify `.gitignore` excludes `node_modules` and datasets first):

```bash
git add .gitignore .gitattributes
git add .
git commit -m "Initial commit - Cataract Detection Web App"
```

### 4. Push to GitHub
Create a new repository on GitHub (e.g., `Cataract-Detection-App`).

```bash
git remote add origin https://github.com/YOUR_USERNAME/Cataract-Detection-App.git
git push -u origin main
```
*Note: The first push might take time as it uploads the 130MB model.*

---

## Part 2: Cloud Deployment (AWS / Azure / DigitalOcean)

The most professional way to deploy this full-stack app is using **Docker Compose** on a generic Linux Virtual Machine (VM).

### Prerequisites
*   A Cloud Account (AWS Account, Azure Portal, or DigitalOcean).
*   A VM instance (e.g., AWS EC2 `t3.medium` or DigitalOcean Droplet with 4GB RAM).
*   **Ubuntu 22.04 LTS** is recommended.

### Steps

#### 1. Prepare Server
SSH into your cloud server:
```bash
ssh ubuntu@YOUR_SERVER_IP
```

Install Docker & Docker Compose:
```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install Docker
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh

# Install Docker Compose Plugin
sudo apt install docker-compose-plugin
```

#### 2. Clone Repository
```bash
git clone https://github.com/YOUR_USERNAME/Cataract-Detection-App.git
cd Cataract-Detection-App
```

#### 3. Run Application
Use the docker-compose file we created to start everything (Frontend, Backend, Database):

```bash
sudo docker compose up -d --build
```
*   `--build`: Builds the images from your Dockerfiles.
*   `-d`: Runs in "detached" mode (background).

#### 4. Access the App
Open your browser and visit:
*   **Web App**: `http://YOUR_SERVER_IP:5173` (configured in docker-compose.yml)
*   **Backend Docs**: `http://YOUR_SERVER_IP:8000/docs`

#### 5. Verify Feature Deployment
Once running, ensure the latest features are active:
*   **Camera Switch**: Check for the "Refresh/Switch" icon in the camera view (top-left).
*   **PDF Reports**: Run a diagnosis and verify the "Download PDF Report" button works.
*   **Robust Detection**: Test with "Macro" eye shots to verify the new detection logic.

### Important Notes
*   **Security**: Ensure your cloud firewall (AWS Security Group) allows inbound traffic on ports `5173` (Frontend) and `8000` (Backend).
*   **Resilience**: The containers are configured with `restart: unless-stopped`, meaning they will automatically reboot if the server restarts.
*   **Production**: For a real domain (`www.cataract-ai.com`), you would place Nginx in front of these containers as a reverse proxy.

---

## Alternative: Easy Deployment (Render.com)

If you don't want to manage a server, you can use **Render**.

1.  **Backend**: Create a "Web Service", connect your Git repo.
    *   Build Command: `pip install -r web_app/backend/requirements.txt`
    *   Start Command: `uvicorn web_app.backend.main:app --host 0.0.0.0 --port $PORT`
    *   Env Vars: Set `PYTHON_VERSION` to `3.9`.
2.  **Frontend**: Create a "Static Site" or "Web Service".
    *   Build Command: `cd web_app/frontend && npm install && npm run build`
    *   Publish Directory: `web_app/frontend/dist`
    *   Rewrites: Redirect all rules to `index.html` (for React Router).
3.  **Model**: You won't be able to easily upload the model to Render limit via Git LFS sometimes. It's better to host the `.pth` file on AWS S3 or Google Drive (direct link) and add a script to download it when the backend starts.

**Recommendation**: Stick to the **Docker/VM method** (Part 2) as it perfectly mirrors your local setup.
