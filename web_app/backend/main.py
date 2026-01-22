from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response
from inference import analyze_image_stream
from report import router as report_router, generate_report, ReportRequest
import uvicorn

app = FastAPI(title="Cataract Detection API", version="1.0")

# CORS Setup (Allow Frontend to connect)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # In production, verify specific origin
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include Reports
# app.include_router(report_router) # Or just direct link for simplicity

@app.get("/")
def read_root():
    return {"message": "Cataract Detection API is running"}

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
        traceback.print_exc() # Print to console
        # Return error in body for easier debugging
        return {"error": str(e), "traceback": traceback.format_exc()}
        # Or raise HTTPException but users often miss the console log. 
        # For now, let's keep HTTPException but add logging.
        # raise HTTPException(status_code=500, detail=str(e))

@app.post("/report")
async def create_report(request: ReportRequest):
    pdf_bytes = await generate_report(request)
    return Response(content=pdf_bytes, media_type="application/pdf", headers={"Content-Disposition": "attachment; filename=report.pdf"})

if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
