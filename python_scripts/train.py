import tensorflow as tf
from tensorflow.keras.preprocessing.image import ImageDataGenerator
from tensorflow.keras import layers, models
from tensorflow.keras.applications import EfficientNetB0
from tensorflow.keras.callbacks import EarlyStopping, ReduceLROnPlateau
import os
from PIL import Image
import glob

# =====================================================
# 1. Dataset Setup
# =====================================================
train_dir = r"D:\Cataract Detection\Cataract Dataset\train"
test_dir = r"D:\Cataract Detection\Cataract Dataset\test"

# ✅ Function to convert all dataset images to RGB
def convert_to_rgb(folder_path):
    """Convert all images in a folder (and subfolders) to RGB mode."""
    image_extensions = ("*.jpg", "*.jpeg", "*.png")
    for ext in image_extensions:
        for file in glob.glob(os.path.join(folder_path, "**", ext), recursive=True):
            try:
                img = Image.open(file)
                if img.mode != "RGB":
                    img = img.convert("RGB")
                    img.save(file)
            except Exception as e:
                print(f"⚠️ Skipping {file}: {e}")

print("🔄 Converting all training and testing images to RGB...")
convert_to_rgb(train_dir)
convert_to_rgb(test_dir)
print("✅ Image conversion completed.\n")

# =====================================================
# 2. Image Preprocessing & Enhanced Data Augmentation
# =====================================================
img_size = (224, 224)
batch_size = 32

train_datagen = ImageDataGenerator(
    rescale=1.0 / 255,
    rotation_range=30,  # Increased from 20
    zoom_range=0.3,    # Increased from 0.2
    width_shift_range=0.2,  # Added
    height_shift_range=0.2, # Added
    shear_range=0.2,   # Added
    horizontal_flip=True,
    fill_mode='nearest'
)

test_datagen = ImageDataGenerator(rescale=1.0 / 255)

train_generator = train_datagen.flow_from_directory(
    train_dir,
    target_size=img_size,
    batch_size=batch_size,
    color_mode='rgb',
    class_mode='binary'
)

test_generator = test_datagen.flow_from_directory(
    test_dir,
    target_size=img_size,
    batch_size=batch_size,
    color_mode='rgb',
    class_mode='binary'
)

# =====================================================
# 3. Model Definition (EfficientNetB0)
# =====================================================
tf.keras.backend.clear_session()

input_shape = (224, 224, 3)

base_model = EfficientNetB0(
    weights=None,
    include_top=False,
    input_shape=input_shape
)

# Load pretrained weights
try:
    pretrained = EfficientNetB0(
        weights='imagenet',
        include_top=False,
        input_shape=input_shape
    )
    base_model.set_weights(pretrained.get_weights())
    print("✅ Pretrained weights loaded successfully.")
except Exception as e:
    print(f"⚠️ Skipping pretrained weights: {e}")

base_model.trainable = False

# =====================================================
# 4. Enhanced Classification Head
# =====================================================
model = models.Sequential([
    base_model,
    layers.GlobalAveragePooling2D(),
    layers.BatchNormalization(),  # Added
    layers.Dropout(0.4),          # Increased from 0.3
    layers.Dense(256, activation='relu'),  # Increased from 128
    layers.BatchNormalization(),  # Added
    layers.Dropout(0.4),          # Increased from 0.3
    layers.Dense(1, activation='sigmoid')
])

model.compile(
    optimizer=tf.keras.optimizers.Adam(learning_rate=0.001),
    loss='binary_crossentropy',
    metrics=['accuracy']
)

model.summary()

# =====================================================
# 5. Model Training with Callbacks
# =====================================================
epochs = 20  # Increased from 10

# Early stopping to prevent overfitting
early_stopping = EarlyStopping(
    monitor='val_accuracy',
    patience=5,
    restore_best_weights=True
)

# Reduce learning rate when plateau
lr_reducer = ReduceLROnPlateau(
    monitor='val_loss',
    factor=0.5,
    patience=3,
    min_lr=1e-6
)

history = model.fit(
    train_generator,
    epochs=epochs,
    validation_data=test_generator,
    callbacks=[early_stopping, lr_reducer]
)

# =====================================================
# 6. Fine-tuning
# =====================================================
base_model.trainable = True

# Fine-tune only the top layers
for layer in base_model.layers[:-20]:  # Freeze all but the last 20 layers
    layer.trainable = False

model.compile(
    optimizer=tf.keras.optimizers.Adam(learning_rate=1e-5),
    loss='binary_crossentropy',
    metrics=['accuracy']
)

fine_tune_epochs = 10  # Increased from 5
history_fine = model.fit(
    train_generator,
    epochs=fine_tune_epochs,
    validation_data=test_generator,
    callbacks=[early_stopping, lr_reducer]
)

# =====================================================
# 7. Save the Model
# =====================================================
save_path = r"D:\Cataract Detection\cataract_model.h5"
model.save(save_path)
print(f"✅ Model saved successfully at: {save_path}")