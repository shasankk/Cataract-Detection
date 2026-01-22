
import cv2
import torch
import torch.nn as nn
from torchvision import models, transforms
from PIL import Image
import numpy as np
import os

# --- Configuration ---
IMG_SIZE = 224
DEVICE = torch.device("cuda" if torch.cuda.is_available() else "cpu")
MODEL_PATH = "d:/Cataract Detection/hybridensemblemodel_clahe.pth"
IMAGE_PATH = "C:/Users/91817/.gemini/antigravity/brain/d5bfa2d8-1a89-468b-a82a-ac8da7522b47/uploaded_image_1768371327181.png"
class_names = ['Normal', 'cataract']

# --- Preprocessing Functions ---
def apply_clahe(image):
    lab = cv2.cvtColor(image, cv2.COLOR_RGB2LAB)
    l, a, b = cv2.split(lab)
    clahe = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8, 8))
    cl = clahe.apply(l)
    limg = cv2.merge((cl, a, b))
    return cv2.cvtColor(limg, cv2.COLOR_LAB2RGB)

def crop_image_from_gray(img, tol=7):
    if img.ndim == 2:
        mask = img > tol
        return img[np.ix_(mask.any(1), mask.any(0))]
    elif img.ndim == 3:
        gray_img = cv2.cvtColor(img, cv2.COLOR_RGB2GRAY)
        mask = gray_img > tol
        check_shape = img[:,:,0][np.ix_(mask.any(1), mask.any(0))].shape[0]
        if (check_shape == 0): return img
        else:
            img1 = img[:,:,0][np.ix_(mask.any(1), mask.any(0))]
            img2 = img[:,:,1][np.ix_(mask.any(1), mask.any(0))]
            img3 = img[:,:,2][np.ix_(mask.any(1), mask.any(0))]
            img = np.stack([img1, img2, img3], axis=-1)
        return img

def ben_preprocessing(image, sigmaX=10):
    image = crop_image_from_gray(image)
    image = cv2.resize(image, (IMG_SIZE, IMG_SIZE))
    image = cv2.addWeighted(image, 4, cv2.GaussianBlur(image, (0,0), sigmaX), -4, 128)
    return image

# --- Model Definition ---
class HybridCataractModel(nn.Module):
    def __init__(self, num_classes=2):
        super(HybridCataractModel, self).__init__()
        self.resnet = models.resnet50(weights=None)
        self.resnet_features = nn.Sequential(*list(self.resnet.children())[:-1])
        self.effnet = models.efficientnet_b0(weights=None)
        self.effnet_features = self.effnet.features
        self.avgpool = nn.AdaptiveAvgPool2d(1)
        self.classifier = nn.Sequential(
            nn.Linear(2048 + 1280, 512),
            nn.BatchNorm1d(512),
            nn.ReLU(),
            nn.Dropout(0.4),
            nn.Linear(512, num_classes)
        )

    def forward(self, x):
        x1 = torch.flatten(self.resnet_features(x), 1)
        x2 = torch.flatten(self.avgpool(self.effnet_features(x)), 1)
        x_cat = torch.cat((x1, x2), dim=1)
        return self.classifier(x_cat)

# --- Main Debugging Logic ---
def debug_inference():
    print(f"Loading model from {MODEL_PATH}...")
    model = HybridCataractModel(num_classes=2)
    try:
        state_dict = torch.load(MODEL_PATH, map_location=DEVICE)
        model.load_state_dict(state_dict)
        model.to(DEVICE)
        model.eval()
    except Exception as e:
        print(f"Error loading model: {e}")
        return

    img = cv2.imread(IMAGE_PATH)
    if img is None:
        print("Error reading image.")
        return

    # Setup visualization
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    height, width = img.shape[:2]
    img_area = height * width
    min_dim = min(height, width)

    face_cascade = cv2.CascadeClassifier(cv2.data.haarcascades + 'haarcascade_frontalface_default.xml')
    eye_cascade = cv2.CascadeClassifier(cv2.data.haarcascades + 'haarcascade_eye.xml')

    final_eyes = []

    # 1. Try Face Detection
    faces = face_cascade.detectMultiScale(gray, 1.3, 5)
    if len(faces) > 0:
        print("✅ Face Detected...")
        faces = sorted(faces, key=lambda x: x[2]*x[3], reverse=True)
        (fx, fy, fw, fh) = faces[0]
        roi_h = int(fh * 0.6)
        roi_gray = gray[fy:fy+roi_h, fx:fx+fw]
        eyes = eye_cascade.detectMultiScale(roi_gray, scaleFactor=1.1, minNeighbors=5, minSize=(20, 20))
        for (ex, ey, ew, eh) in eyes:
            final_eyes.append((fx+ex, fy+ey, ew, eh))
    else:
        print("⚠️ No Face Detected. Using Robust Eye Search...")
        # Dynamic MinSize
        dynamic_min = (int(min_dim * 0.1), int(min_dim * 0.1))
        eyes = eye_cascade.detectMultiScale(gray, 1.1, 5, minSize=dynamic_min)
        
        valid_eyes = []
        for (ex, ey, ew, eh) in eyes:
            if (ew * eh) > 0.05 * img_area:
                valid_eyes.append((ex, ey, ew, eh))
        
        if len(valid_eyes) < 2:
                print("  ℹ️ < 2 eyes found. Retrying with AGGRESSIVE search...")
                # Slightly smaller minSize for aggressive search
                agg_min_size = (int(min_dim * 0.05), int(min_dim * 0.05))
                eyes_aggressive = eye_cascade.detectMultiScale(gray, scaleFactor=1.05, minNeighbors=2, minSize=agg_min_size)
                
                for (ex, ey, ew, eh) in eyes_aggressive:
                    eye_area = ew * eh
                    # Lower threshold for aggressive search
                    if eye_area > 0.03 * img_area:
                        # Check overlap with existing valid_eyes
                        is_duplicate = False
                        center_x, center_y = ex + ew/2, ey + eh/2
                        for (vx, vy, vw, vh) in valid_eyes:
                                v_center_x, v_center_y = vx + vw/2, vy + vh/2
                                dist = ((center_x - v_center_x)**2 + (center_y - v_center_y)**2)**0.5
                                if dist < vw * 0.5:
                                    is_duplicate = True
                                    break
                        if not is_duplicate:
                            valid_eyes.append((ex, ey, ew, eh))
        
        # Sort by Area
        valid_eyes = sorted(valid_eyes, key=lambda x: x[2]*x[3], reverse=True)[:2]
        
        # Spatial checks (Proximity/Vertical)
        if len(valid_eyes) == 2:
                (x1, y1, w1, h1) = valid_eyes[0]
                (x2, y2, w2, h2) = valid_eyes[1]
                cx1, cx2 = x1+w1/2, x2+w2/2
                cy1, cy2 = y1+h1/2, y2+h2/2
                avg_w = (w1+w2)/2
                avg_h = (h1+h2)/2
                
                if abs(cy1 - cy2) > avg_h * 1.5 or abs(cx1 - cx2) < avg_w * 1.2:
                    print("  ⚠️ Failed Geometric Check -> Fallback to Full Image")
                    final_eyes = [(0, 0, width, height)]
                else:
                    final_eyes = valid_eyes
        elif len(valid_eyes) == 0:
                final_eyes = [(0, 0, width, height)]
        else:
                final_eyes = valid_eyes

    final_transform = transforms.Compose([
        transforms.ToTensor(),
        transforms.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225])
    ])
    
    eyes_to_process = []
    print(f"Found {len(final_eyes)} potential eye regions.")
    for i, (ex, ey, ew, eh) in enumerate(final_eyes):
        eye_bgr = img[ey:ey+eh, ex:ex+ew]
        eyes_to_process.append((f"Eye_{i}", eye_bgr))

    for name, eye_bgr in eyes_to_process:
        print(f"\nProcessing {name} (Size: {eye_bgr.shape})...")
        cv2.imwrite(f"debug_{name}_raw.jpg", eye_bgr)
        
        img_rgb = cv2.cvtColor(eye_bgr, cv2.COLOR_BGR2RGB)
        img_prep = ben_preprocessing(img_rgb)
        img_clahe = apply_clahe(img_prep)
        
        cv2.imwrite(f"debug_{name}_preprocessed.jpg", cv2.cvtColor(img_clahe, cv2.COLOR_RGB2BGR))
        
        img_pil = Image.fromarray(img_clahe)
        img_tensor = final_transform(img_pil).unsqueeze(0).to(DEVICE)
        
        with torch.no_grad():
            output = model(img_tensor)
            probs = torch.softmax(output, dim=1)
            
        p0 = probs[0][0].item()
        p1 = probs[0][1].item()
        
        print(f"  Raw Logits: {output.cpu().numpy()}")
        print(f"  Probabilities: Normal (0): {p0:.4f}, Cataract (1): {p1:.4f}")
        print(f"  Predicted: {class_names[torch.argmax(probs).item()]}")

if __name__ == "__main__":
    debug_inference()
