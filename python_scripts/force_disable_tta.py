
import json
import os

source_path = "d:/Cataract Detection/newnotebook_testing_clahe.ipynb"

def update_notebook():
    with open(source_path, 'r', encoding='utf-8') as f:
        nb = json.load(f)

    # 1. code for predict_eye_status (NO TTA, return probs)
    predict_code = [
        "# --- Prediction Function (With CLAHE, NO TTA) ---\n",
        "final_transform = transforms.Compose([\n",
        "    transforms.ToTensor(),\n",
        "    transforms.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225])\n",
        "])\n",
        "\n",
        "def predict_eye_status(eye_img_bgr):\n",
        "    if model is None: return \"Model Not Loaded\", 0.0, [0.0, 0.0]\n",
        "    \n",
        "    # 1. Preprocessing Pipeline\n",
        "    img_rgb = cv2.cvtColor(eye_img_bgr, cv2.COLOR_BGR2RGB)\n",
        "    \n",
        "    # Apply the same CLAHE + Ben's as Training\n",
        "    img = ben_preprocessing(img_rgb)\n",
        "    img = apply_clahe(img)\n",
        "    \n",
        "    # Convert to PIL for Transform\n",
        "    img_pil = Image.fromarray(img)\n",
        "    img_tensor = final_transform(img_pil).unsqueeze(0).to(DEVICE)\n",
        "    \n",
        "    # 2. Prediction (NO TTA - Single Pass for Debugging)\n",
        "    with torch.no_grad():\n",
        "        out1 = model(img_tensor)\n",
        "        prob1 = torch.softmax(out1, dim=1)\n",
        "        \n",
        "        # Use single probabilities\n",
        "        avg_prob = prob1\n",
        "        conf, pred_idx = torch.max(avg_prob, 1)\n",
        "        \n",
        "    probs_list = avg_prob[0].cpu().numpy().tolist()\n",
        "    # Print to stdout for debugging\n",
        "    print(f\"  [Debug] Probs: Normal={probs_list[0]:.4f}, Cataract={probs_list[1]:.4f}\")\n",
        "    return class_names[pred_idx.item()], conf.item(), probs_list\n"
    ]

    # 2. code for analyze_image_clahe (Visualize Probs)
    analyze_code = [
        "# --- Robust Analysis Function (Same as Testing Notebook) ---\n",
        "face_cascade = cv2.CascadeClassifier(cv2.data.haarcascades + 'haarcascade_frontalface_default.xml')\n",
        "eye_cascade = cv2.CascadeClassifier(cv2.data.haarcascades + 'haarcascade_eye.xml')\n",
        "\n",
        "def analyze_image_clahe(image_path):\n",
        "    if not os.path.exists(image_path):\n",
        "        print(f\"File not found: {image_path}\")\n",
        "        return\n",
        "\n",
        "    img = cv2.imread(image_path)\n",
        "    if img is None: return\n",
        "    \n",
        "    # Setup visualization\n",
        "    result_img = img.copy()\n",
        "    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)\n",
        "    height, width = img.shape[:2]\n",
        "    img_area = height * width\n",
        "    min_dim = min(height, width)\n",
        "\n",
        "    final_eyes = []\n",
        "\n",
        "    # 1. Try Face Detection\n",
        "    faces = face_cascade.detectMultiScale(gray, 1.3, 5)\n",
        "    if len(faces) > 0:\n",
        "        print(\"✅ Face Detected...\")\n",
        "        faces = sorted(faces, key=lambda x: x[2]*x[3], reverse=True)\n",
        "        (fx, fy, fw, fh) = faces[0]\n",
        "        cv2.rectangle(result_img, (fx, fy), (fx+fw, fy+fh), (255, 255, 0), 2)\n",
        "        roi_h = int(fh * 0.6)\n",
        "        roi_gray = gray[fy:fy+roi_h, fx:fx+fw]\n",
        "        eyes = eye_cascade.detectMultiScale(roi_gray, scaleFactor=1.1, minNeighbors=5, minSize=(20, 20))\n",
        "        for (ex, ey, ew, eh) in eyes:\n",
        "            final_eyes.append((fx+ex, fy+ey, ew, eh))\n",
        "    else:\n",
        "        print(\"⚠️ No Face Detected. Using Robust Eye Search...\")\n",
        "        # Dynamic MinSize\n",
        "        dynamic_min = (int(min_dim * 0.1), int(min_dim * 0.1))\n",
        "        eyes = eye_cascade.detectMultiScale(gray, 1.1, 5, minSize=dynamic_min)\n",
        "        \n",
        "        valid_eyes = []\n",
        "        for (ex, ey, ew, eh) in eyes:\n",
        "            if (ew * eh) > 0.05 * img_area:\n",
        "                valid_eyes.append((ex, ey, ew, eh))\n",
        "        \n",
        "        if len(valid_eyes) < 2:\n",
        "             # Aggressive Fallback\n",
        "             agg_min = (int(min_dim * 0.05), int(min_dim * 0.05))\n",
        "             eyes_agg = eye_cascade.detectMultiScale(gray, 1.05, 2, minSize=agg_min)\n",
        "             for (ex, ey, ew, eh) in eyes_agg:\n",
        "                  if (ew*eh) > 0.03 * img_area:\n",
        "                      # Check overlap\n",
        "                      is_duplicate = False\n",
        "                      cx, cy = ex+ew/2, ey+eh/2\n",
        "                      for (vx, vy, vw, vh) in valid_eyes:\n",
        "                          vcx, vcy = vx+vw/2, vy+vh/2\n",
        "                          dist = ((cx-vcx)**2 + (cy-vcy)**2)**0.5\n",
        "                          if dist < vw * 0.5:\n",
        "                              is_duplicate = True\n",
        "                              break\n",
        "                      if not is_duplicate:\n",
        "                          valid_eyes.append((ex, ey, ew, eh))\n",
        "        \n",
        "        # Sort by Area\n",
        "        valid_eyes = sorted(valid_eyes, key=lambda x: x[2]*x[3], reverse=True)[:2]\n",
        "        # Spatial checks (Proximity/Vertical)\n",
        "        if len(valid_eyes) == 2:\n",
        "             (x1, y1, w1, h1) = valid_eyes[0]\n",
        "             (x2, y2, w2, h2) = valid_eyes[1]\n",
        "             cx1, cx2 = x1+w1/2, x2+w2/2\n",
        "             cy1, cy2 = y1+h1/2, y2+h2/2\n",
        "             avg_w = (w1+w2)/2\n",
        "             avg_h = (h1+h2)/2\n",
        "             \n",
        "             if abs(cy1 - cy2) > avg_h * 1.5 or abs(cx1 - cx2) < avg_w * 1.2:\n",
        "                  print(\"  ⚠️ Failed Geometric Check -> Fallback to Full Image\")\n",
        "                  final_eyes = [(0, 0, width, height)]\n",
        "             else:\n",
        "                  final_eyes = valid_eyes\n",
        "        elif len(valid_eyes) == 0:\n",
        "             final_eyes = [(0, 0, width, height)]\n",
        "        else:\n",
        "             final_eyes = valid_eyes\n",
        "\n",
        "    # Inference & Vis\n",
        "    cropped_results = []\n",
        "    for i, (ex, ey, ew, eh) in enumerate(final_eyes):\n",
        "        eye_roi = img[ey:ey+eh, ex:ex+ew]\n",
        "        label, conf, probs = predict_eye_status(eye_roi)\n",
        "        \n",
        "        color = (0, 255, 0) if label == 'Normal' else (255, 0, 0)\n",
        "        cv2.rectangle(result_img, (ex, ey), (ex+ew, ey+eh), color, 3)\n",
        "        # Show probs in main image text too\n",
        "        label_text = f\"{label} {conf:.2f}\" \n",
        "        cv2.putText(result_img, label_text, (ex, ey-10), cv2.FONT_HERSHEY_SIMPLEX, 0.7, color, 2)\n",
        "        cropped_results.append((eye_roi, label, conf, probs))\n",
        "\n",
        "    plt.figure(figsize=(8, 8))\n",
        "    plt.imshow(cv2.cvtColor(result_img, cv2.COLOR_BGR2RGB))\n",
        "    plt.axis('off')\n",
        "    plt.title(f\"CLAHE Model Detection | {len(final_eyes)} Eyes\")\n",
        "    plt.show()\n",
        "\n",
        "    for i, (cr, lbl, cnf, p) in enumerate(cropped_results):\n",
        "        plt.figure(figsize=(3,3))\n",
        "        plt.imshow(cv2.cvtColor(cr, cv2.COLOR_BGR2RGB))\n",
        "        # Detailed title with probabilities\n",
        "        title = f\"{lbl} ({cnf*100:.1f}%)\\nNormal: {p[0]:.2f} | Cataract: {p[1]:.2f}\"\n",
        "        plt.title(title, color='green' if lbl=='Normal' else 'red', fontsize=10)\n",
        "        plt.axis('off')\n",
        "        plt.show()\n"
    ]

    found_predict = False
    found_analyze = False

    for cell in nb['cells']:
        if cell['cell_type'] == 'code':
            source_str = "".join(cell['source'])
            
            if "def predict_eye_status(eye_img_bgr):" in source_str:
                cell['source'] = predict_code
                found_predict = True
                print("Replaced predict_eye_status.")
            
            if "def analyze_image_clahe(image_path):" in source_str:
                cell['source'] = analyze_code
                found_analyze = True
                print("Replaced analyze_image_clahe.")

    if found_predict and found_analyze:
        with open(source_path, 'w', encoding='utf-8') as f:
            json.dump(nb, f, indent=4)
        print("Notebook successfully forced update.")
    else:
        print(f"Update failed. Found Predict: {found_predict}, Found Analyze: {found_analyze}")

if __name__ == "__main__":
    update_notebook()
