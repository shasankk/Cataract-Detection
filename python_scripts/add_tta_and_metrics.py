import json
import os

NOTEBOOK_PATH = "d:/Cataract Detection/newnotebook_testing_clahe.ipynb"

def update_notebook():
    if not os.path.exists(NOTEBOOK_PATH):
        print(f"Notebook not found: {NOTEBOOK_PATH}")
        return

    with open(NOTEBOOK_PATH, 'r', encoding='utf-8') as f:
        nb = json.load(f)

    # 1. New TTA Logic for predict_eye_status
    tta_logic = r"""# --- Prediction Function (With CLAHE & TTA) ---
final_transform = transforms.Compose([
    transforms.ToTensor(),
    transforms.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225])
])

def predict_eye_status(eye_img_bgr):
    if model is None: return "Model Not Loaded", 0.0, [0.0, 0.0]
    
    # 1. Preprocessing Pipeline
    img_rgb = cv2.cvtColor(eye_img_bgr, cv2.COLOR_BGR2RGB)
    
    # Apply the same CLAHE + Ben's as Training
    img = ben_preprocessing(img_rgb)
    img = apply_clahe(img)
    
    # 2. TTA (Test Time Augmentation)
    # Original
    img_pil = Image.fromarray(img)
    # Horizontal Flip
    img_flipped_pil = Image.fromarray(cv2.flip(img, 1))
    
    # Batch both
    t1 = final_transform(img_pil)
    t2 = final_transform(img_flipped_pil)
    batch = torch.stack([t1, t2]).to(DEVICE)
    
    # Prediction
    with torch.no_grad():
        out = model(batch)
        probs = torch.softmax(out, dim=1)
        
        # Average probability of Original + Flipped
        avg_prob = torch.mean(probs, dim=0)
        conf, pred_idx = torch.max(avg_prob, 0)
        
    probs_list = avg_prob.cpu().numpy().tolist()
    # Print to stdout for debugging
    print(f"  [TTA] Probs: Normal={probs_list[0]:.4f}, Cataract={probs_list[1]:.4f}")
    return class_names[pred_idx.item()], conf.item(), probs_list
"""

    # 2. New Cell for calculating Test Set Accuracy
    accuracy_cell_source = r"""# --- Calculate Accuracy on Test Set (SOTA TTA) ---
from sklearn.metrics import classification_report, accuracy_score
from tqdm import tqdm

def evaluate_test_set(test_dir):
    print(f"\nEvaluating on Test Set: {test_dir}")
    if not os.path.exists(test_dir):
        print("Test directory not found.")
        return

    y_true = []
    y_pred = []
    
    # Iterate through class folders
    for label in class_names:
        class_dir = os.path.join(test_dir, label)
        if not os.path.exists(class_dir):
            # Try handling case sensitivity or typo 'catract' if exists
            if label == 'cataract' and os.path.exists(os.path.join(test_dir, 'catract')):
                 class_dir = os.path.join(test_dir, 'catract')
            else:
                 continue
            
        print(f"Processing class: {label} from {class_dir}")
        for img_name in tqdm(os.listdir(class_dir)):
            img_path = os.path.join(class_dir, img_name)
            img = cv2.imread(img_path)
            if img is None: continue
            
            # Predict with TTA
            pred_label, conf, _ = predict_eye_status(img)
            
            y_true.append(label)
            y_pred.append(pred_label)

    # Calculate Metrics
    acc = accuracy_score(y_true, y_pred)
    print(f"\nTest Accuracy (SOTA TTA): {acc*100:.2f}%")
    print("\nClassification Report:")
    print(classification_report(y_true, y_pred, target_names=class_names))

# Run Evaluation
TEST_DIR_PATH = r'd:/Cataract Detection/split_eye_dataset/test'
evaluate_test_set(TEST_DIR_PATH)
"""

    # Apply Updates
    updated_tta = False
    
    # Find and Replace predict_eye_status
    for cell in nb.get('cells', []):
        if cell.get('cell_type') == 'code':
            source = "".join(cell.get('source', []))
            if "def predict_eye_status" in source:
                print("Found predict_eye_status cell. Updating with TTA logic...")
                cell['source'] = [line + '\n' for line in tta_logic.splitlines()]
                updated_tta = True
    
    # Append Accuracy Cell
    accuracy_cell = {
        "cell_type": "code",
        "execution_count": None,
        "metadata": {},
        "outputs": [],
        "source": [line + '\n' for line in accuracy_cell_source.splitlines()]
    }
    
    nb['cells'].append(accuracy_cell)
    print("Appended Test Set Accuracy Calculation cell.")

    if updated_tta:
        with open(NOTEBOOK_PATH, 'w', encoding='utf-8') as f:
            json.dump(nb, f, indent=1)
        print("Notebook updated successfully.")
    else:
        print("Warning: Could not find 'predict_eye_status' to update.")

if __name__ == "__main__":
    update_notebook()
