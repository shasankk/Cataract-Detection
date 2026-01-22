import os
import cv2
import numpy as np
import torch
import torch.nn as nn
from torch.utils.data import Dataset, DataLoader
from torchvision import models, transforms
from PIL import Image
from tqdm import tqdm

# --- Configuration ---
TEST_DIR = "split_eye_dataset/test"
MODEL_PATH = "hybridensemblemodel_clahe.pth"
IMG_SIZE = 224
DEVICE = torch.device("cuda" if torch.cuda.is_available() else "cpu")
BATCH_SIZE = 16  # Adjust based on VRAM

print(f"Using Device: {DEVICE}")

# --- Preprocessing Functions (Exact Match to Training) ---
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

# --- Model Architecture ---
class HybridCataractModel(nn.Module):
    def __init__(self, num_classes=2):
        super(HybridCataractModel, self).__init__()
        # ResNet50
        self.resnet = models.resnet50(weights=None)
        self.resnet_features = nn.Sequential(*list(self.resnet.children())[:-1]) 
        
        # EfficientNetB0
        self.effnet = models.efficientnet_b0(weights=None)
        self.effnet_features = self.effnet.features
        self.avgpool = nn.AdaptiveAvgPool2d(1)
        
        # Classifier
        self.classifier = nn.Sequential(
            nn.Linear(2048 + 1280, 512),
            nn.BatchNorm1d(512), 
            nn.ReLU(),
            nn.Dropout(0.4),
            nn.Linear(512, num_classes)
        )
        
    def forward(self, x):
        x1 = self.resnet_features(x)
        x1 = torch.flatten(x1, 1)
        x2 = self.effnet_features(x)
        x2 = self.avgpool(x2)
        x2 = torch.flatten(x2, 1)
        x_cat = torch.cat((x1, x2), dim=1)
        out = self.classifier(x_cat)
        return out

# --- Custom Dataset for Evaluation ---
class CataractTestDataset(Dataset):
    def __init__(self, root_dir, transform=None):
        self.root_dir = root_dir
        self.transform = transform
        self.image_paths = []
        self.labels = []
        self.classes = sorted(os.listdir(root_dir))
        
        print(f"Found Classes: {self.classes}")
        
        for idx, cls_name in enumerate(self.classes):
            cls_folder = os.path.join(root_dir, cls_name)
            for img_name in os.listdir(cls_folder):
                if img_name.lower().endswith(('.png', '.jpg', '.jpeg')):
                    self.image_paths.append(os.path.join(cls_folder, img_name))
                    self.labels.append(idx)

    def __len__(self):
        return len(self.image_paths)

    def __getitem__(self, idx):
        img_path = self.image_paths[idx]
        label = self.labels[idx]
        
        # Open with CV2 for BGR -> RGB conversion consistent with preprocessing
        image = cv2.imread(img_path)
        image = cv2.cvtColor(image, cv2.COLOR_BGR2RGB)
        
        # Apply Preprocessing
        image = ben_preprocessing(image)
        image = apply_clahe(image)
        
        # Convert to PIL for Transforms
        img_pil = Image.fromarray(image)
        
        if self.transform:
            img_tensor = self.transform(img_pil)
        else:
            img_tensor = transforms.ToTensor()(img_pil)
            
        return img_tensor, label

# --- Main Evaluation Function ---
def evaluate():
    # 1. Load Model
    model = HybridCataractModel(num_classes=2)
    try:
        model.load_state_dict(torch.load(MODEL_PATH, map_location=DEVICE))
        print("Model Loaded Successfully.")
    except Exception as e:
        print(f"Error loading model: {e}")
        return

    model.to(DEVICE)
    model.eval()

    # 2. Prepare Data
    val_transforms = transforms.Compose([
        transforms.ToTensor(),
        transforms.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225])
    ])

    test_dataset = CataractTestDataset(TEST_DIR, transform=val_transforms)
    test_loader = DataLoader(test_dataset, batch_size=BATCH_SIZE, shuffle=False, num_workers=0)

    correct = 0
    total = 0
    
    print("\nStarting Evaluation with TTA (Test Time Augmentation)...")
    
    with torch.no_grad():
        for images, labels in tqdm(test_loader):
            images = images.to(DEVICE)
            labels = labels.to(DEVICE)
            
            # --- TTA: Original ---
            outputs_orig = model(images)
            probs_orig = torch.softmax(outputs_orig, dim=1)
            
            # --- TTA: Horizontal Flip ---
            images_flipped = torch.flip(images, [3]) # Flip width dimension
            outputs_flip = model(images_flipped)
            probs_flip = torch.softmax(outputs_flip, dim=1)
            
            # --- Average Predictions ---
            avg_probs = (probs_orig + probs_flip) / 2
            _, predicted = torch.max(avg_probs, 1)
            
            total += labels.size(0)
            correct += (predicted == labels).sum().item()

    accuracy = 100 * correct / total
    print(f"\n{'='*30}")
    print(f"Test Set Accuracy: {accuracy:.2f}%")
    print(f"{'='*30}\n")

if __name__ == "__main__":
    evaluate()
