import os
import uvicorn
from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response
from contextlib import asynccontextmanager
from inference import analyze_image_stream, load_model
from report import generate_report, ReportRequest

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Load the ML model
    print("Pre-loading model...")
    load_model()
    yield
    # Clean up the ML models and release the resources
    print("Cleaning up app...")

app = FastAPI(title="Cataract Detection API", version="1.0", lifespan=lifespan)

# CORS Setup (Allow Frontend to connect from any live URL / Vercel / Localhost)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
def read_root():
    return {
        "service": "Cataract Detection API",
        "status": "online",
        "docs_url": "/docs"
    }

@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "service": "cataract-detection-api"
    }

@app.post("/predict")
async def predict(file: UploadFile = File(...)):
    if not file.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="File must be an image")
    
    contents = await file.read()
    try:
        results = analyze_image_stream(contents)
        return results
    except Exception as e:
        import traceback
        traceback.print_exc()
        return {"error": str(e), "traceback": traceback.format_exc()}

@app.post("/report")
async def create_report(request: ReportRequest):
    pdf_bytes = await generate_report(request)
    return Response(content=pdf_bytes, media_type="application/pdf", headers={"Content-Disposition": "attachment; filename=report.pdf"})

if __name__ == "__main__":
    port = int(os.environ.get("PORT", 8000))
    uvicorn.run("main:app", host="0.0.0.0", port=port, reload=False)

