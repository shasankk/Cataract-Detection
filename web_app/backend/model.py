import torch
import torch.nn as nn
from torchvision import models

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
        x1 = torch.flatten(self.resnet_features(x), 1)
        x2 = torch.flatten(self.avgpool(self.effnet_features(x)), 1)
        x_cat = torch.cat((x1, x2), dim=1)
        return self.classifier(x_cat)
