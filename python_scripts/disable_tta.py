
import json
import os

source_path = "d:/Cataract Detection/newnotebook_testing_clahe.ipynb"

def disable_tta():
    with open(source_path, 'r', encoding='utf-8') as f:
        nb = json.load(f)

    # New predict_eye_status function (NO TTA, and prints probabilities)
    new_predict_code = [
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
        "    # 2. Prediction (NO TTA - Debugging Misclassification)\n",
        "    with torch.no_grad():\n",
        "        out1 = model(img_tensor)\n",
        "        prob1 = torch.softmax(out1, dim=1)\n",
        "        \n",
        "        # Just use single forward pass\n",
        "        avg_prob = prob1\n",
        "        conf, pred_idx = torch.max(avg_prob, 1)\n",
        "        \n",
        "    probs_list = avg_prob[0].cpu().numpy().tolist()\n",
        "    return class_names[pred_idx.item()], conf.item(), probs_list\n"
    ]

    # Update analyze_image_clahe to handle new return signature and plot probs
    # We locate the specific lines where plot title is set
    
    # But wait, analyze_image_clahe is a huge function. 
    # It's better to verify if I can just swap the predict function and modify the plotting line.
    
    found_predict = False
    found_analyze = False
    
    for cell in nb['cells']:
        if cell['cell_type'] == 'code':
            source = cell['source']
            source_str = "".join(source)
            
            # Replace predict_eye_status
            if "def predict_eye_status(eye_img_bgr):" in source_str:
                cell['source'] = new_predict_code
                found_predict = True
                print("Updated predict_eye_status.")
            
            # Update analyze_image_clahe call site
            if "def analyze_image_clahe(image_path):" in source_str:
                new_source = []
                for line in source:
                    if "label, conf = predict_eye_status(eye_roi)" in line:
                        new_source.append(line.replace("label, conf", "label, conf, probs"))
                    elif "ax.set_title(f\"{label} {conf:.2f}\"" in line:
                        # Replace title line to show detailed probabilities
                        new_source.append("                ax.set_title(f\"{label} {conf:.2f}\\nN:{probs[0]:.2f} C:{probs[1]:.2f}\", fontsize=10, color=color)\n")
                    else:
                        new_source.append(line)
                cell['source'] = new_source
                found_analyze = True
                print("Updated analyze_image_clahe plotting.")

    if found_predict and found_analyze:
        with open(source_path, 'w', encoding='utf-8') as f:
            json.dump(nb, f, indent=4)
        print("Notebook updated: TTA Disabled, Detailed Probabilities Added.")
    else:
        print("One or more target blocks not found.")

if __name__ == "__main__":
    disable_tta()
