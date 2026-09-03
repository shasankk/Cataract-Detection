# 🌐 Ultimate Guide: Make Cataract Detection Live to the World

This guide walks you through deploying your **Cataract Detection AI** system so that anyone, anywhere in the world can access it via a live URL on their mobile phone or PC.

---

## 🏛️ Architecture Breakdown

| Component | Platform | Role | Why This Platform? | Cost |
| :--- | :--- | :--- | :--- | :--- |
| **Backend & Model** | **Hugging Face Spaces** (Docker) | Runs FastAPI, PyTorch model (~131MB), OpenCV, CLAHE, PDF generator | **16 GB RAM + 2 vCPUs** free. Handles heavy deep learning without crashing (unlike Render's 512MB RAM limit). | **100% FREE** |
| **Database & Storage** | **Supabase** | Cloud PostgreSQL & S3 Storage | Stores patient scan history, diagnosis logs, uploaded eye images, and PDF reports. | **100% FREE** |
| **Frontend UI** | **Vercel** | Vite + React + Tailwind Web App | Lightning-fast edge CDN, instant global HTTPS, continuous deployment from GitHub. | **100% FREE** |

---

## Step 1: Set Up Supabase (Database & Cloud Storage) — ~3 Minutes

Supabase gives your app a persistent cloud memory so scans taken on a phone or laptop are safely stored and visible in the **Scan History** tab.

1. Go to [https://supabase.com](https://supabase.com) and click **Start your project** (Sign in with GitHub).
2. Click **New Project**:
   - **Name**: `cataract-detection`
   - **Database Password**: Choose a strong password (save it).
   - **Region**: Choose the region closest to you (e.g. *Central India / Singapore / US East*).
   - Click **Create new project**. Wait ~1 minute for provisioning.
3. In the left sidebar, click **SQL Editor** (the `>_` icon).
4. Click **New Query**, open the [supabase_setup.sql](file:///d:/Cataract%20Detection/supabase_setup.sql) file in this repository, copy all its content, paste it into the editor, and click **Run**.
   - *This creates the `scans` table, enables Row Level Security, and creates the `eye-scans` and `reports` public storage buckets.*
5. In the left sidebar, click **Project Settings** (gear icon) -> **API**.
6. Copy the following two values and keep them handy:
   - **Project URL** (e.g. `https://xyzcompany.supabase.co`)
   - **Project API Anon/Public Key** (starts with `eyJh...`)

---

## Step 2: Deploy Backend & Model to Hugging Face Spaces — ~5 Minutes

Hugging Face Spaces runs your custom Docker container with 16GB RAM for free.

### Method A: Connect Directly from Hugging Face (Easiest)

1. Go to [https://huggingface.co](https://huggingface.co) and sign up / log in.
2. In the top right, click your profile picture -> **New Space**.
3. Fill out the details:
   - **Space Name**: `cataract-detection-api`
   - **License**: `mit`
   - **Select the Space SDK**: Choose **Docker** -> **Blank**.
   - **Space Hardware**: Free `CPU basic • 2 vCPU • 16 GB RAM` (Default).
   - **Visibility**: **Public**.
   - Click **Create Space**.
4. You will see Git clone instructions for your new Space. Example:
   ```bash
   git clone https://huggingface.co/spaces/YOUR_USERNAME/cataract-detection-api
   ```
5. Copy the backend files into this folder:
   - `Dockerfile` (from `web_app/backend/Dockerfile`)
   - `README.md` (from `web_app/backend/README.md`)
   - `requirements.txt` (from `web_app/backend/requirements.txt`)
   - `main.py` (from `web_app/backend/main.py`)
   - `inference.py` (from `web_app/backend/inference.py`)
   - `model.py` (from `web_app/backend/model.py`)
   - `report.py` (from `web_app/backend/report.py`)
   - `utils.py` (from `web_app/backend/utils.py`)
   - `haarcascade_eye.xml` and `haarcascade_frontalface_default.xml`
   - `hybridensemblemodel_clahe.pth` (the ~131MB model file)
6. Push with Git LFS:
   ```bash
   cd cataract-detection-api
   git lfs install
   git lfs track "*.pth"
   git add .gitattributes
   git add .
   git commit -m "Deploy Cataract Detection Docker API"
   git push
   ```
7. Hugging Face will automatically trigger the Docker build.
   - You can watch the build logs live on the Hugging Face Space page.
   - Once complete, the status pill will turn green: **Running**.
8. Click the **Embed this Space** or three dots `...` in the top right -> **Direct URL**.
   - Your permanent live API URL will look like:
     `https://YOUR_USERNAME-cataract-detection-api.hf.space`
   - Test it in your browser: `https://YOUR_USERNAME-cataract-detection-api.hf.space/health`
   - You will see: `{"status": "healthy", "service": "cataract-detection-api"}`.

---

## Step 3: Deploy Frontend to Vercel — ~3 Minutes

Now connect your GitHub repository to Vercel.

1. Make sure your GitHub repository (`shasankk/Cataract-Detection`) is up to date:
   ```bash
   git add .
   git commit -m "feat: live cloud deployment with Hugging Face, Supabase, and History"
   git push origin main
   ```
2. Go to [https://vercel.com](https://vercel.com) and log in with GitHub.
3. Click **Add New...** -> **Project**.
4. Select your **`Cataract-Detection`** repository and click **Import**.
5. Configure the build settings:
   - **Framework Preset**: Vite (detected automatically).
   - **Root Directory**: Click **Edit** and select **`web_app/frontend`**.
   - **Build Command**: `npm run build` (default).
   - **Output Directory**: `dist` (default).
6. Expand **Environment Variables** and add:

| Key | Value | Notes |
| :--- | :--- | :--- |
| `VITE_API_BASE_URL` | `https://YOUR_USERNAME-cataract-detection-api.hf.space` | *Your live Hugging Face Space URL from Step 2 (do not add a trailing slash)* |
| `VITE_SUPABASE_URL` | `https://xyzcompany.supabase.co` | *From Supabase API settings* |
| `VITE_SUPABASE_ANON_KEY` | `eyJhbGci...` | *From Supabase API settings* |

7. Click **Deploy**.
   - Vercel builds the React app in ~30 seconds and assigns you a free public HTTPS domain:
     `https://cataract-detection-xxxx.vercel.app`

---

## Step 4: Verification & Live Testing

1. Open your new Vercel link (`https://your-app.vercel.app`) on your mobile phone or laptop.
2. Navigate to **Analyze**:
   - Optional: Enter a Patient Name (e.g. *Alice Smith*).
   - Click **Use Camera** to take an eye photo, or upload an image.
   - Click **Run Diagnostics**.
3. **Verify Results**:
   - The diagnosis badge (*Cataract* or *Normal*) appears with confidence score and annotated eye crop.
   - Notice the blue pill: `Synced to Supabase`.
4. Click **Download PDF Report**:
   - A clinical report is generated and downloaded immediately to your device.
5. Click the **History** tab in the navbar:
   - Notice the record you just created is stored in the cloud table with timestamps and details!

---

## 🛠️ Summary of Files Created / Updated

- [`web_app/backend/Dockerfile`](file:///d:/Cataract%20Detection/web_app/backend/Dockerfile): Updated with non-root UID 1000 and dynamic port `$PORT` (7860 for Hugging Face, 8000 for local Docker).
- [`web_app/backend/README.md`](file:///d:/Cataract%20Detection/web_app/backend/README.md): Hugging Face Space metadata specification.
- [`web_app/backend/main.py`](file:///d:/Cataract%20Detection/web_app/backend/main.py): Added `/health` liveness endpoint and cross-origin CORS headers.
- [`supabase_setup.sql`](file:///d:/Cataract%20Detection/supabase_setup.sql): Ready-to-execute schema for PostgreSQL table and public storage buckets.
- [`web_app/frontend/src/services/supabase.js`](file:///d:/Cataract%20Detection/web_app/frontend/src/services/supabase.js): Cloud database & storage client with graceful fallback.
- [`web_app/frontend/src/services/api.js`](file:///d:/Cataract%20Detection/web_app/frontend/src/services/api.js): Centralized API request handler with `VITE_API_BASE_URL`.
- [`web_app/frontend/src/pages/History.jsx`](file:///d:/Cataract%20Detection/web_app/frontend/src/pages/History.jsx): Clinical records viewer with search, filter, and report download.
- [`web_app/frontend/src/pages/Analyzer.jsx`](file:///d:/Cataract%20Detection/web_app/frontend/src/pages/Analyzer.jsx): Updated to sync with Supabase and call live backend.
- [`web_app/frontend/vercel.json`](file:///d:/Cataract%20Detection/web_app/frontend/vercel.json): SPA rewrite rules to prevent 404 on page refresh.
- [`docker-compose.yml`](file:///d:/Cataract%20Detection/docker-compose.yml): Updated backend volume path for smooth local development.
