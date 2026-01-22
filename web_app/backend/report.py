from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from reportlab.lib.pagesizes import letter
from reportlab.pdfgen import canvas
from reportlab.lib import colors
from io import BytesIO
from datetime import datetime
import base64
from reportlab.lib.utils import ImageReader

from typing import Optional, List, Dict

router = APIRouter()

class EyeResult(BaseModel):
    id: int
    label: str
    confidence: float
    image: Optional[str] = None # Base64 string
    probs: Optional[Dict[str, float]] = None
    box: Optional[List[int]] = None
    debug: Optional[Dict[str, str]] = None

class ReportRequest(BaseModel):
    eyes: List[EyeResult]
    annotated_image: Optional[str] = None # Base64 string for main image
    date: str = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    error: Optional[str] = None
    face_detected: Optional[bool] = None

@router.post("/generate_report")
async def generate_report(request: ReportRequest):
    try:
        buffer = BytesIO()
        c = canvas.Canvas(buffer, pagesize=letter)
        width, height = letter

        # Header
        c.setFont("Helvetica-Bold", 24)
        c.setFillColor(colors.HexColor("#0284c7"))
        c.drawCentredString(width / 2, height - 50, "CataractAI")
        
        c.setFont("Helvetica", 18)
        c.setFillColor(colors.black)
        c.drawCentredString(width / 2, height - 80, "Clinical Diagnosis Report")
        
        c.setFont("Helvetica", 10)
        c.setFillColor(colors.gray)
        c.drawCentredString(width / 2, height - 100, f"Generated on: {request.date}")
        
        c.setStrokeColor(colors.HexColor("#0284c7"))
        c.line(50, height - 110, width - 50, height - 110)

        # Content
        y_position = height - 150
        
        # Draw Main Annotated Image
        if request.annotated_image:
            try:
                # Decode Base64 to Image
                img_data = base64.b64decode(request.annotated_image.split(',')[1])
                img = ImageReader(BytesIO(img_data))
                
                # Draw Image (Centered, max width 400)
                img_width = 400
                img_height = 300 # Approximate aspect ratio, ReportLab scales it
                c.drawImage(img, (width - img_width)/2, y_position - img_height, width=img_width, height=img_height, preserveAspectRatio=True)
                y_position -= (img_height + 30)
            except Exception as e:
                print(f"Error drawing main image: {e}")

        if not request.eyes:
            c.setFont("Helvetica", 12)
            c.setFillColor(colors.black)
            c.drawString(50, y_position, "No clean eye regions were detected in the uploaded image.")
        else:
            for eye in request.eyes:
                # Check for page break
                if y_position < 100:
                    c.showPage()
                    y_position = height - 50
                
                # Card Background
                c.setFillColor(colors.HexColor("#f8fafc"))
                c.roundRect(50, y_position - 80, width - 100, 80, 10, fill=1, stroke=0)
                
                # Draw Eye Crop Image
                if eye.image:
                    try:
                        eye_data = base64.b64decode(eye.image.split(',')[1])
                        eye_img = ImageReader(BytesIO(eye_data))
                        c.drawImage(eye_img, 60, y_position - 70, width=60, height=60, preserveAspectRatio=True)
                    except Exception as e:
                        print(f"Error drawing eye crop: {e}")

                # Text Info (Offset by image width if present)
                text_x = 140 if eye.image else 70
                
                # Eye Title
                c.setFont("Helvetica-Bold", 14)
                c.setFillColor(colors.black)
                c.drawString(text_x, y_position - 25, f"Eye #{eye.id}")
                
                # Diagnosis
                c.setFont("Helvetica", 12)
                c.drawString(text_x, y_position - 45, "Diagnosis:")
                
                # Label Color
                if "Normal" in eye.label:
                    c.setFillColor(colors.HexColor("#16a34a")) # Green
                else:
                    c.setFillColor(colors.HexColor("#dc2626")) # Red
                
                c.setFont("Helvetica-Bold", 12)
                c.drawString(text_x + 70, y_position - 45, eye.label)
                
                # Confidence
                c.setFillColor(colors.HexColor("#0284c7")) # Blue
                c.setFont("Courier-Bold", 12)
                conf_text = f"Confidence: {eye.confidence * 100:.2f}%"
                c.drawRightString(width - 70, y_position - 45, conf_text)
                
                y_position -= 100 # Move down for next item

        # Footer
        c.setFont("Helvetica", 8)
        c.setFillColor(colors.gray)
        disclaimer = "Disclaimer: AI-generated screening report. Consult an ophthalmologist for final diagnosis."
        c.drawCentredString(width / 2, 30, disclaimer)
        c.drawCentredString(width / 2, 20, "CataractAI © 2026")

        c.save()
        buffer.seek(0)
        return buffer.getvalue()

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
