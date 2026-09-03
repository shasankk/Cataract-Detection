import os
import cv2
import base64
import torch
import numpy as np
from PIL import Image
from torchvision import transforms
from model import HybridCataractModel
from utils import ben_preprocessing, apply_clahe

# --- Path Setup ---
BASE_DIR = os.path.dirname(os.path.abspath(__file__))

# Configuration
# Resolving Model Path
MODEL_PATH = os.path.join(BASE_DIR, "hybridensemblemodel_clahe.pth")

HAAR_CASCADE_DIR = cv2.data.haarcascades
DEVICE = torch.device("cuda" if torch.cuda.is_available() else "cpu")
class_names = ['Normal', 'cataract']

# Load Model
model = None
def load_model(path=MODEL_PATH):
    global model
    if model is None:
        if os.path.exists(path):
            print(f"Loading model from {path}...")
            import gc
            torch.set_num_threads(1)
            m = HybridCataractModel(num_classes=2)
            state_dict = torch.load(path, map_location=DEVICE)
            m.load_state_dict(state_dict)
            del state_dict
            gc.collect()
            m.to(DEVICE)
            m.eval()
            model = m
            print("Model loaded successfully with optimized memory.")
        else:
            print(f"Error: Model not found at {path}")


# Inference Setup
test_transform = transforms.Compose([
    transforms.ToTensor(),
    transforms.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225])
])

# Load Cascades
def get_cascade_path(filename):
    local_path = os.path.join(BASE_DIR, filename)
    if os.path.exists(local_path):
        return local_path
    return os.path.join(HAAR_CASCADE_DIR, filename)

face_cascade_path = get_cascade_path('haarcascade_frontalface_default.xml')
eye_cascade_path = get_cascade_path('haarcascade_eye.xml')

face_cascade = cv2.CascadeClassifier(face_cascade_path)
eye_cascade = cv2.CascadeClassifier(eye_cascade_path)

if face_cascade.empty():
    print(f"WARNING: Face cascade failed to load from {face_cascade_path}")
if eye_cascade.empty():
    print(f"WARNING: Eye cascade failed to load from {eye_cascade_path}")

def predict_eye_status(eye_img_bgr):
    if model is None: load_model()
    if model is None: return "Error", 0.0, [0.0, 0.0]
    
    # Preprocess
    img_rgb = cv2.cvtColor(eye_img_bgr, cv2.COLOR_BGR2RGB)
    img_ben = ben_preprocessing(img_rgb)
    img_clahe = apply_clahe(img_ben)
    
    # TTA
    img_pil = Image.fromarray(img_clahe)
    img_flipped_pil = Image.fromarray(cv2.flip(img_clahe, 1))
    
    t1 = test_transform(img_pil)
    t2 = test_transform(img_flipped_pil)
    batch = torch.stack([t1, t2]).to(DEVICE)
    
    with torch.no_grad():
        outputs = model(batch)
        probs = torch.softmax(outputs, dim=1)
        avg_prob = torch.mean(probs, dim=0)
        conf, pred_idx = torch.max(avg_prob, 0)
        
    return {
        "label": class_names[pred_idx.item()], 
        "conf": conf.item(), 
        "probs": avg_prob.cpu().numpy().tolist(),
        "img_ben": img_ben,
        "img_clahe": img_clahe
    }

def analyze_image_stream(image_bytes):
    # Convert bytes to cv2 image
    nparr = np.frombuffer(image_bytes, np.uint8)
    img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
    
    if img is None: return {"error": "Invalid image"}

    # OPTIMIZATION: Resize huge images (e.g., 4K/12MP) to speeding up face detection
    # Max dimension 2000px is plenty for eye detection
    h, w = img.shape[:2]
    max_dim = 2000
    if max(h, w) > max_dim:
        scale = max_dim / max(h, w)
        img = cv2.resize(img, None, fx=scale, fy=scale, interpolation=cv2.INTER_AREA)

    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    height, width = img.shape[:2]
    img_area = height * width
    min_dim = min(height, width)

    final_eyes = []

    # 1. Face Detection
    faces = face_cascade.detectMultiScale(gray, 1.3, 5)

    if len(faces) > 1:
        return {
            "eyes": [],
            "face_detected": True,
            "annotated_image": None,
            "error": "Multiple faces detected. Please upload an image with only one face."
        }
    
    # Strategy A: Face-Based Search
    if len(faces) > 0:
        faces = sorted(faces, key=lambda x: x[2]*x[3], reverse=True)
        (fx, fy, fw, fh) = faces[0]
        roi_h = int(fh * 0.6)
        roi_gray = gray[fy:fy+roi_h, fx:fx+fw]
        eyes = eye_cascade.detectMultiScale(roi_gray, scaleFactor=1.1, minNeighbors=5, minSize=(20, 20))
        
        face_eyes_clean = []
        for (ex, ey, ew, eh) in eyes:
            # GEOMETRIC FILTER 1: Vertical Position
            if (ey + eh/2) > (roi_h * 0.85): 
                continue
            face_eyes_clean.append((fx+ex, fy+ey, ew, eh))
            
        # GEOMETRIC FILTER 2: Pair Alignment
        if len(face_eyes_clean) >= 2:
             candidates = sorted(face_eyes_clean, key=lambda x: x[2]*x[3], reverse=True)[:4]
             best_pair = []
             found_aligned = False
             
             for i in range(len(candidates)):
                 for j in range(i+1, len(candidates)):
                     (x1, y1, w1, h1) = candidates[i]
                     (x2, y2, w2, h2) = candidates[j]
                     y_diff = abs(y1 - y2)
                     if y_diff < (fh * 0.1): 
                         best_pair = [candidates[i], candidates[j]]
                         found_aligned = True
                         break
                 if found_aligned: break
             
             if found_aligned:
                 final_eyes = sorted(best_pair, key=lambda x: x[0])
             else:
                 final_eyes = sorted(candidates[:2], key=lambda x: x[0])
        elif len(face_eyes_clean) == 1:
             final_eyes = face_eyes_clean

    # Strategy B: Fallback / Robust Search (Global)
    # Run if no eyes found in face OR no face detected at all
    if len(final_eyes) == 0:
        # Robust Search
        dynamic_min = (int(min_dim * 0.1), int(min_dim * 0.1))
        eyes = eye_cascade.detectMultiScale(gray, 1.1, 5, minSize=dynamic_min)
        valid_eyes = []
        for (ex, ey, ew, eh) in eyes:
            if (ew * eh) > 0.005 * img_area:
                valid_eyes.append((ex, ey, ew, eh))
        
        if len(valid_eyes) < 2:
             agg_min = (int(min_dim * 0.05), int(min_dim * 0.05))
             eyes_agg = eye_cascade.detectMultiScale(gray, 1.05, 3, minSize=agg_min)
             for (ex, ey, ew, eh) in eyes_agg:
                  if (ew*eh) > 0.003 * img_area:
                      is_duplicate = False
                      cx, cy = ex+ew/2, ey+eh/2
                      for (vx, vy, vw, vh) in valid_eyes:
                          vcx, vcy = vx+vw/2, vy+vh/2
                          dist = ((cx-vcx)**2 + (cy-vcy)**2)**0.5
                          if dist < vw * 0.5:
                              is_duplicate = True
                              break
                      if not is_duplicate:
                          valid_eyes.append((ex, ey, ew, eh))
        
        # Sort by size (largest first)
        candidates = sorted(valid_eyes, key=lambda x: x[2]*x[3], reverse=True)

        if len(candidates) >= 2:
             # Geometric Pair Validation
             found_pair = False
             best_pair = []
             for i in range(len(candidates)):
                 for j in range(i + 1, len(candidates)):
                     e1 = candidates[i]
                     e2 = candidates[j]
                     (x1, y1, w1, h1) = e1
                     (x2, y2, w2, h2) = e2
                     
                     # 1. Y-Alignment
                     y_diff = abs(y1 - y2)
                     max_h = max(h1, h2)
                     if y_diff > 0.5 * max_h: continue
                         
                     # 2. Size Similarity
                     area1 = w1 * h1
                     area2 = w2 * h2
                     size_ratio = min(area1, area2) / max(area1, area2)
                     if size_ratio < 0.5: continue
                         
                     # 3. Overlap
                     center1_x = x1 + w1/2
                     center2_x = x2 + w2/2
                     dist_x = abs(center1_x - center2_x)
                     min_dist = (w1 + w2) / 2 * 0.8
                     if dist_x < min_dist: continue

                     pair = [e1, e2]
                     best_pair = sorted(pair, key=lambda x: x[0])
                     found_pair = True
                     break
                 if found_pair: break
             
             if found_pair:
                 final_eyes = best_pair
             else:
                 # If strict pair validation failed:
                 # Check if we have at least 2 candidates that are non-overlapping?
                 if len(candidates) >= 2:
                     e1 = candidates[0]
                     e2 = candidates[1]
                     # Simple overlap check
                     (x1, y1, w1, h1) = e1
                     (x2, y2, w2, h2) = e2
                     center1_x = x1 + w1/2
                     center2_x = x2 + w2/2
                     dist_x = abs(center1_x - center2_x)
                     min_dist = (w1 + w2) / 2 * 0.5 # Less strict distribution
                     
                     if dist_x > min_dist:
                         # They are distinct enough, let's return them both
                         # Sort L to R
                         final_eyes = sorted([e1, e2], key=lambda x: x[0])
                     else:
                         # Too close/overlapping, likely same eye detected twice
                         # Fallback to Single Macro Eye
                         if (w1 * h1) > 0.1 * img_area:
                              final_eyes = [e1]
                 elif len(candidates) == 1:
                     (ex, ey, ew, eh) = candidates[0]
                     if (ew * eh) > 0.1 * img_area:
                         final_eyes = [candidates[0]]

        elif len(candidates) == 1:
             # Single Candidate check
             (ex, ey, ew, eh) = candidates[0]
             # Allow if it's a reasonably large eye (Macro)
             if (ew * eh) > 0.1 * img_area: # > 10% of image area
                 final_eyes = [candidates[0]]

    # --- CROSS-VALIDATION: Face vs Eyes ---
    # If we found eyes via Fallback (Strategy B), check if the "Face" detection (Strategy A failure) is valid.
    # Often in Macro shots, the pupil is falsely detected as a "Face".
    if len(final_eyes) > 0 and len(faces) > 0:
        valid_faces = []
        for (fx, fy, fw, fh) in faces:
             # Check if at least one eye is essentially inside this face
             is_containing = False
             face_area = fw * fh
             
             for (ex, ey, ew, eh) in final_eyes:
                 # Check geometric containment
                 # Eye Center
                 ecx, ecy = ex + ew/2, ey + eh/2
                 
                 # Is Eye Center inside Face Box?
                 if (ecx > fx and ecx < fx+fw and ecy > fy and ecy < fy+fh):
                     # Also check size ratio. Eye shouldn't be bigger than 50% of face in a normal shot
                     # But in Macro, Eye might be huge.
                     # If Eye Area > Face Area, then "Face" is definitely invalid (it's inside the eye)
                     eye_area = ew * eh
                     if eye_area > face_area:
                         is_containing = False # Face is too small, likely a pupil
                     else:
                         is_containing = True 
                     break
             
             if is_containing:
                 valid_faces.append((fx, fy, fw, fh))
        
        # Update faces list. If empty, no face box will be drawn.
        faces = valid_faces

    if len(final_eyes) == 0:
        if len(faces) > 0:
            # Face detected but eyes missing -> Likely Closed Eyes or Sunglasses
            return {
                "eyes": [],
                "face_detected": True,
                "annotated_image": None,
                "error": "Face detected, but eyes are not visible. Please open your eyes wide or remove sunglasses."
            }
        else:
            # No face detected -> Likely Object or Animal
            return {
                "eyes": [],
                "face_detected": False,
                "annotated_image": None,
                "error": "No human face detected. Please upload a clear photo of a human face (animals/objects not supported)."
            }

    results = []
    
    # Draw annotations on main image
    annotated_img = img.copy()
    
    # Draw Face Box if detected
    if len(faces) > 0:
        (fx, fy, fw, fh) = faces[0]
        # Draw Face Box (Cyan)
        cv2.rectangle(annotated_img, (fx, fy), (fx+fw, fy+fh), (255, 255, 0), 2)
        cv2.putText(annotated_img, "Face", (fx, fy-10), cv2.FONT_HERSHEY_SIMPLEX, 0.8, (255, 255, 0), 2)
    
    # Process Eyes & Draw Boxes
    for i, (ex, ey, ew, eh) in enumerate(final_eyes):
        eye_roi = img[ey:ey+eh, ex:ex+ew]
        pred_result = predict_eye_status(eye_roi)
        
        label = pred_result['label']
        conf = pred_result['conf']
        probs = pred_result['probs']
        
        # Color based on label
        color = (0, 255, 0) if label == 'Normal' else (0, 0, 255) # BGR
        
        # Draw on main image
        cv2.rectangle(annotated_img, (ex, ey), (ex+ew, ey+eh), color, 2)
        cv2.putText(annotated_img, f"Eye {i+1}", (ex, ey-10), cv2.FONT_HERSHEY_SIMPLEX, 0.7, color, 2)
        
        # Convert crop to base64
        _, buffer_eye = cv2.imencode('.jpg', eye_roi)
        eye_b64 = base64.b64encode(buffer_eye).decode('utf-8')
        
        # Encode intermediate debug images
        _, buf_ben = cv2.imencode('.jpg', pred_result['img_ben'])
        ben_b64 = base64.b64encode(buf_ben).decode('utf-8')
        
        _, buf_clahe = cv2.imencode('.jpg', pred_result['img_clahe'])
        clahe_b64 = base64.b64encode(buf_clahe).decode('utf-8')
        
        eyedata = {
            "id": i + 1,
            "label": label,
            "confidence": float(conf),
            "probs": {"Normal": probs[0], "Cataract": probs[1]},
            "box": [int(ex), int(ey), int(ew), int(eh)],
            "image": f"data:image/jpeg;base64,{eye_b64}",
            "debug": {
                "step_1_crop": f"data:image/jpeg;base64,{eye_b64}",
                "step_2_ben": f"data:image/jpeg;base64,{ben_b64}",
                "step_3_clahe": f"data:image/jpeg;base64,{clahe_b64}"
            }
        }
        results.append(eyedata)
    
    # Convert Annotated Main Image to Base64
    _, buffer_main = cv2.imencode('.jpg', annotated_img)
    main_b64 = base64.b64encode(buffer_main).decode('utf-8')
        
    return {
        "eyes": results, 
        "face_detected": len(faces) > 0,
        "annotated_image": f"data:image/jpeg;base64,{main_b64}"
    }
