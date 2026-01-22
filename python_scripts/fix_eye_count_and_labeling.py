import json
import os

NOTEBOOK_PATH = "d:/Cataract Detection/newnotebook_testing_clahe.ipynb"

def fix_notebook():
    if not os.path.exists(NOTEBOOK_PATH):
        print(f"Notebook not found: {NOTEBOOK_PATH}")
        return

    with open(NOTEBOOK_PATH, 'r', encoding='utf-8') as f:
        nb = json.load(f)

    # The Logic to Inject
    new_logic = r"""# --- Analyze Image Function (Strict 2-Eye Limit & Labels) ---
face_cascade = cv2.CascadeClassifier(cv2.data.haarcascades + 'haarcascade_frontalface_default.xml')
eye_cascade = cv2.CascadeClassifier(cv2.data.haarcascades + 'haarcascade_eye.xml')

def analyze_image_clahe(image_path):
    if not os.path.exists(image_path):
        print(f"File not found: {image_path}")
        return

    img = cv2.imread(image_path)
    if img is None: return
    
    # Setup visualization
    result_img = img.copy()
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    height, width = img.shape[:2]
    img_area = height * width
    min_dim = min(height, width)

    final_eyes = []

    # 1. Try Face Detection
    faces = face_cascade.detectMultiScale(gray, 1.3, 5)
    
    print(f"\n{'='*20}\nAnalyzing: {os.path.basename(image_path)}\n{'='*20}")

    if len(faces) > 0:
        print("✅ Face Detected. Searching for eyes in upper face region...")
        faces = sorted(faces, key=lambda x: x[2]*x[3], reverse=True)
        (fx, fy, fw, fh) = faces[0]
        
        cv2.rectangle(result_img, (fx, fy), (fx+fw, fy+fh), (255, 255, 0), 2)
        cv2.putText(result_img, "Face", (fx, fy-10), cv2.FONT_HERSHEY_SIMPLEX, 0.9, (255, 255, 0), 2)
        
        roi_h = int(fh * 0.6)
        roi_gray = gray[fy:fy+roi_h, fx:fx+fw]
        eyes = eye_cascade.detectMultiScale(roi_gray, scaleFactor=1.1, minNeighbors=5, minSize=(20, 20))
        
        valid_eyes = []
        for (ex, ey, ew, eh) in eyes:
            valid_eyes.append((fx+ex, fy+ey, ew, eh))
            
        # STRICT LIMIT: Sort by Area, Take Top 2
        valid_eyes = sorted(valid_eyes, key=lambda x: x[2]*x[3], reverse=True)[:2]
        
        # Sort Left-to-Right for consistent "Eye 1", "Eye 2" labels
        valid_eyes = sorted(valid_eyes, key=lambda x: x[0])
        final_eyes = valid_eyes

    else:
        print("⚠️ No Face Detected. Robust Search...")
        # Dynamic MinSize
        dynamic_min = (int(min_dim * 0.1), int(min_dim * 0.1))
        eyes = eye_cascade.detectMultiScale(gray, 1.1, 5, minSize=dynamic_min)
        
        valid_eyes = []
        for (ex, ey, ew, eh) in eyes:
            if (ew * eh) > 0.05 * img_area:
                valid_eyes.append((ex, ey, ew, eh))
        
        if len(valid_eyes) < 2:
             agg_min = (int(min_dim * 0.05), int(min_dim * 0.05))
             eyes_agg = eye_cascade.detectMultiScale(gray, 1.05, 2, minSize=agg_min)
             for (ex, ey, ew, eh) in eyes_agg:
                  if (ew*eh) > 0.03 * img_area:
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
        
        valid_eyes = sorted(valid_eyes, key=lambda x: x[2]*x[3], reverse=True)[:2]
        valid_eyes = sorted(valid_eyes, key=lambda x: x[0])
        
        if len(valid_eyes) == 0:
             final_eyes = [(0, 0, width, height)]
        else:
             final_eyes = valid_eyes

    # Inference & Vis
    cropped_results = []
    print(f"Found {len(final_eyes)} Eyes.")
    
    for i, (ex, ey, ew, eh) in enumerate(final_eyes):
        eye_roi = img[ey:ey+eh, ex:ex+ew]
        label, conf, probs = predict_eye_status(eye_roi) # Assuming predict_eye_status is available
        
        color = (0, 255, 0) if label == 'Normal' else (0, 0, 255) # Red for Cataract
        cv2.rectangle(result_img, (ex, ey), (ex+ew, ey+eh), color, 3)
        
        # Label: "Eye 1", "Eye 2"
        label_text = f"Eye {i+1}"
        cv2.putText(result_img, label_text, (ex, ey-10), cv2.FONT_HERSHEY_SIMPLEX, 0.7, color, 2)
        
        cropped_results.append((eye_roi, label, conf, probs))

    plt.figure(figsize=(10, 10))
    plt.imshow(cv2.cvtColor(result_img, cv2.COLOR_BGR2RGB))
    plt.axis('off')
    plt.title(f"Detection | {len(final_eyes)} Eyes Found")
    plt.show()

    for i, (cr, lbl, cnf, p) in enumerate(cropped_results):
        plt.figure(figsize=(4, 4))
        plt.imshow(cv2.cvtColor(cr, cv2.COLOR_BGR2RGB))
        # Title as requested: "Eye 1: Normal \n Confidence..."
        # Format: Eye X: Label \n Confidence: XX%
        title = f"Eye {i+1}: {lbl}\nConfidence: {cnf*100:.2f}%"
        plt.title(title, color='green' if lbl=='Normal' else 'red', fontsize=12)
        plt.axis('off')
        plt.show()

# Alias for compatibility if needed
analyze_image = analyze_image_clahe
"""
    
    # In Jupyter Notebook JSON, source is a list of strings (lines).
    # We will join them to search.
    
    updated = False
    cells = nb.get('cells', [])
    for cell in cells:
        if cell.get('cell_type') == 'code':
            source_lines = cell.get('source', [])
            source_text = "".join(source_lines)
            
            # Check for ANY definition of the analysis function
            if "def analyze_image_clahe" in source_text or "def analyze_image(" in source_text:
                print("Found target cell.")
                # Replace content. Split new_logic into lines with \n kept
                cell['source'] = [line + '\n' for line in new_logic.splitlines()]
                # remove last newline if added extra
                if cell['source'][-1].endswith('\n\n'):
                    cell['source'][-1] = cell['source'][-1][:-1]
                updated = True
    
    if updated:
        with open(NOTEBOOK_PATH, 'w', encoding='utf-8') as f:
            json.dump(nb, f, indent=1) # Using indent=1 to keep it readable but compact
        print("Notebook updated successfully.")
    else:
        print("Target function not found in notebook.")

if __name__ == "__main__":
    fix_notebook()
