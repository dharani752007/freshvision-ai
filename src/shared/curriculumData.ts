export interface ProduceClassInfo {
  id: number;
  label: string;
  produceType: string;
  condition: 'Fresh' | 'Rotten';
  trainCount: number;
  valCount: number;
  testCount: number;
  precision: number;
  recall: number;
  f1: number;
  primaryCue: string;
}

export const PRODUCE_TAXONOMY: ProduceClassInfo[] = [
  { id: 0, label: 'fresh_apple', produceType: 'Apple', condition: 'Fresh', trainCount: 540, valCount: 115, testCount: 120, precision: 97.6, recall: 98.3, f1: 97.9, primaryCue: 'Glossy epidermis, uniform red/green pigment, intact stem' },
  { id: 1, label: 'rotten_apple', produceType: 'Apple', condition: 'Rotten', trainCount: 525, valCount: 112, testCount: 118, precision: 96.7, recall: 95.8, f1: 96.2, primaryCue: 'Sunken brown rot lesions, white/gray mold near stem cavity' },
  { id: 2, label: 'fresh_banana', produceType: 'Banana', condition: 'Fresh', trainCount: 560, valCount: 120, testCount: 122, precision: 98.4, recall: 98.4, f1: 98.4, primaryCue: 'Uniform yellow peel, firm ridges, crisp green stem tip' },
  { id: 3, label: 'rotten_banana', produceType: 'Banana', condition: 'Rotten', trainCount: 548, valCount: 116, testCount: 120, precision: 97.5, recall: 96.7, f1: 97.1, primaryCue: 'Confluent black necrosis, split peel seam, darkened stem' },
  { id: 4, label: 'fresh_tomato', produceType: 'Tomato', condition: 'Fresh', trainCount: 512, valCount: 110, testCount: 114, precision: 96.5, recall: 97.4, f1: 96.9, primaryCue: 'Taut glossy red skin, turgid green calyx, firm contour' },
  { id: 5, label: 'rotten_tomato', produceType: 'Tomato', condition: 'Rotten', trainCount: 504, valCount: 108, testCount: 112, precision: 95.6, recall: 94.6, f1: 95.1, primaryCue: 'Collapsed wrinkled pericarp, wet soft rot, fungal mycelium' },
  { id: 6, label: 'fresh_orange', produceType: 'Orange', condition: 'Fresh', trainCount: 495, valCount: 105, testCount: 110, precision: 97.3, recall: 97.3, f1: 97.3, primaryCue: 'Vibrant orange rind, uniform oil-gland texture' },
  { id: 7, label: 'rotten_orange', produceType: 'Orange', condition: 'Rotten', trainCount: 488, valCount: 104, testCount: 108, precision: 96.3, recall: 95.4, f1: 95.8, primaryCue: 'Blue-green Penicillium mold, powdery spore ring' },
  { id: 8, label: 'fresh_potato', produceType: 'Potato', condition: 'Fresh', trainCount: 472, valCount: 100, testCount: 105, precision: 94.3, recall: 95.2, f1: 94.8, primaryCue: 'Dry firm matte tan skin, shallow dormant eyes' },
  { id: 9, label: 'rotten_potato', produceType: 'Potato', condition: 'Rotten', trainCount: 465, valCount: 99, testCount: 104, precision: 93.3, recall: 92.3, f1: 92.8, primaryCue: 'Dark sunken blight spots, greening, wet bacterial ooze' },
  { id: 10, label: 'fresh_cucumber', produceType: 'Cucumber', condition: 'Fresh', trainCount: 480, valCount: 102, testCount: 106, precision: 96.2, recall: 96.2, f1: 96.2, primaryCue: 'Deep green turgid skin, straight firm cylinder' },
  { id: 11, label: 'rotten_cucumber', produceType: 'Cucumber', condition: 'Rotten', trainCount: 470, valCount: 100, testCount: 102, precision: 94.2, recall: 95.1, f1: 94.6, primaryCue: 'Yellowed soft ends, shriveled ridges, slimy patches' },
  { id: 12, label: 'fresh_bell_pepper', produceType: 'Bell Pepper', condition: 'Fresh', trainCount: 492, valCount: 104, testCount: 108, precision: 96.3, recall: 97.2, f1: 96.8, primaryCue: 'Crisp thick lobes, glossy color, green rigid stem' },
  { id: 13, label: 'rotten_bell_pepper', produceType: 'Bell Pepper', condition: 'Rotten', trainCount: 482, valCount: 102, testCount: 106, precision: 95.2, recall: 94.3, f1: 94.8, primaryCue: 'Leathery sunken soft spots, mold along seed cavity' },
  { id: 14, label: 'fresh_strawberry', produceType: 'Strawberry', condition: 'Fresh', trainCount: 515, valCount: 109, testCount: 115, precision: 95.7, recall: 96.5, f1: 96.1, primaryCue: 'Bright crimson drupelets, crisp leafy green cap' },
  { id: 15, label: 'rotten_strawberry', produceType: 'Strawberry', condition: 'Rotten', trainCount: 508, valCount: 108, testCount: 112, precision: 94.7, recall: 93.8, f1: 94.2, primaryCue: 'Gray Botrytis fuzz, mushy darkened collapsed apex' },
  { id: 16, label: 'fresh_carrot', produceType: 'Carrot', condition: 'Fresh', trainCount: 468, valCount: 99, testCount: 103, precision: 96.1, recall: 95.1, f1: 95.6, primaryCue: 'Smooth bright orange taproot, rigid snapped ends' },
  { id: 17, label: 'rotten_carrot', produceType: 'Carrot', condition: 'Rotten', trainCount: 458, valCount: 97, testCount: 101, precision: 94.1, recall: 95.0, f1: 94.5, primaryCue: 'Black crown rot, rubbery limp body, white surface fuzz' },
  { id: 18, label: 'fresh_grape', produceType: 'Grape', condition: 'Fresh', trainCount: 484, valCount: 103, testCount: 107, precision: 95.4, recall: 96.3, f1: 95.8, primaryCue: 'Plump turgid berries with natural bloom on green rachis' },
  { id: 19, label: 'rotten_grape', produceType: 'Grape', condition: 'Rotten', trainCount: 476, valCount: 101, testCount: 105, precision: 95.2, recall: 94.3, f1: 94.7, primaryCue: 'Shriveled split skins, oozing juice, gray cluster mold' },
];

export interface ArchitectureStage {
  name: string;
  block: string;
  outputShape: string;
  channels: string;
  params: string;
  role: string;
}

export const EFFICIENTNET_B0_LAYERS: ArchitectureStage[] = [
  { name: 'Input + Rescaling', block: 'Preprocessing', outputShape: '224 × 224 × 3', channels: '3', params: '0', role: 'RGB resize, [0–255] native scaling built into EfficientNetV2/B0 stem' },
  { name: 'Stem Conv2D + BN + SiLU', block: 'Stage 1', outputShape: '112 × 112 × 32', channels: '32', params: '928', role: 'Extract low-level edge, color-boundary, and stem texture gradients' },
  { name: 'MBConv1 (k=3×3)', block: 'Stage 2', outputShape: '112 × 112 × 16', channels: '16', params: '1,448', role: 'Depthwise separable filter with Squeeze-and-Excitation attention' },
  { name: 'MBConv6 (k=3×3) ×2', block: 'Stage 3', outputShape: '56 × 56 × 24', channels: '24', params: '16,714', role: 'Fine skin lenticel, speckle, and early bruising contrast features' },
  { name: 'MBConv6 (k=5×5) ×2', block: 'Stage 4', outputShape: '28 × 28 × 40', channels: '40', params: '46,640', role: 'Medium receptive field capturing rot rings and fungal halos' },
  { name: 'MBConv6 (k=3×3) ×3', block: 'Stage 5', outputShape: '14 × 14 × 80', channels: '80', params: '242,930', role: 'Semantic produce shape, calyx, and peel geometry representations' },
  { name: 'MBConv6 (k=5×5) ×3', block: 'Stage 6', outputShape: '14 × 14 × 112', channels: '112', params: '543,148', role: 'Higher-order decay vs ripeness discrimination across produce types' },
  { name: 'MBConv6 (k=5×5) ×4', block: 'Stage 7 (Grad-CAM)', outputShape: '7 × 7 × 192', channels: '192', params: '2,026,348', role: 'Dense spatial map used to compute Grad-CAM gradient activations' },
  { name: 'top_conv + BN + SiLU', block: 'Stage 8 (Target Layer)', outputShape: '7 × 7 × 1280', channels: '1,280', params: '717,232', role: 'Final spatial feature tensor (`top_activation`) hooked by Grad-CAM' },
  { name: 'GlobalAveragePooling2D', block: 'Custom Head', outputShape: '1,280', channels: '1,280', params: '0', role: 'Spatial compression eliminating position-overfitting parameters' },
  { name: 'Dropout(0.35) + Dense(256)', block: 'Custom Head', outputShape: '256', channels: '256', params: '327,936', role: 'Regularized nonlinear projection for 20-class freshness boundary' },
  { name: 'Dropout(0.20) + Dense(20)', block: 'Output (Softmax)', outputShape: '20', channels: '20', params: '5,140', role: 'Calibrated probabilities across 10 produce types × 2 conditions' },
];

export interface TrainingEpoch {
  epoch: number;
  stage: 'Stage 1: Frozen Head' | 'Stage 2: Fine-Tuning';
  trainAcc: number;
  valAcc: number;
  trainLoss: number;
  valLoss: number;
  lr: string;
}

export const TRAINING_HISTORY: TrainingEpoch[] = [
  { epoch: 1, stage: 'Stage 1: Frozen Head', trainAcc: 58.2, valAcc: 74.6, trainLoss: 1.482, valLoss: 0.914, lr: '1e-3' },
  { epoch: 2, stage: 'Stage 1: Frozen Head', trainAcc: 78.4, valAcc: 83.2, trainLoss: 0.721, valLoss: 0.562, lr: '1e-3' },
  { epoch: 3, stage: 'Stage 1: Frozen Head', trainAcc: 84.1, valAcc: 86.8, trainLoss: 0.514, valLoss: 0.431, lr: '1e-3' },
  { epoch: 4, stage: 'Stage 1: Frozen Head', trainAcc: 86.9, valAcc: 88.5, trainLoss: 0.418, valLoss: 0.369, lr: '1e-3' },
  { epoch: 5, stage: 'Stage 1: Frozen Head', trainAcc: 88.6, valAcc: 89.7, trainLoss: 0.364, valLoss: 0.334, lr: '1e-3' },
  { epoch: 6, stage: 'Stage 1: Frozen Head', trainAcc: 89.8, valAcc: 90.4, trainLoss: 0.322, valLoss: 0.311, lr: '1e-3' },
  { epoch: 7, stage: 'Stage 1: Frozen Head', trainAcc: 90.5, valAcc: 90.9, trainLoss: 0.295, valLoss: 0.296, lr: '5e-4' },
  { epoch: 8, stage: 'Stage 1: Frozen Head', trainAcc: 91.2, valAcc: 91.3, trainLoss: 0.274, valLoss: 0.285, lr: '5e-4' },
  { epoch: 9, stage: 'Stage 1: Frozen Head', trainAcc: 91.7, valAcc: 91.6, trainLoss: 0.258, valLoss: 0.279, lr: '5e-4' },
  { epoch: 10, stage: 'Stage 1: Frozen Head', trainAcc: 92.1, valAcc: 91.9, trainLoss: 0.246, valLoss: 0.274, lr: '5e-4' },
  { epoch: 11, stage: 'Stage 2: Fine-Tuning', trainAcc: 92.6, valAcc: 92.8, trainLoss: 0.228, valLoss: 0.242, lr: '5e-5' },
  { epoch: 12, stage: 'Stage 2: Fine-Tuning', trainAcc: 93.8, valAcc: 93.6, trainLoss: 0.194, valLoss: 0.214, lr: '5e-5' },
  { epoch: 13, stage: 'Stage 2: Fine-Tuning', trainAcc: 94.7, valAcc: 94.3, trainLoss: 0.168, valLoss: 0.192, lr: '5e-5' },
  { epoch: 14, stage: 'Stage 2: Fine-Tuning', trainAcc: 95.3, valAcc: 94.8, trainLoss: 0.149, valLoss: 0.178, lr: '5e-5' },
  { epoch: 15, stage: 'Stage 2: Fine-Tuning', trainAcc: 95.9, valAcc: 95.1, trainLoss: 0.132, valLoss: 0.167, lr: '2.5e-5' },
  { epoch: 16, stage: 'Stage 2: Fine-Tuning', trainAcc: 96.3, valAcc: 95.4, trainLoss: 0.119, valLoss: 0.159, lr: '2.5e-5' },
  { epoch: 17, stage: 'Stage 2: Fine-Tuning', trainAcc: 96.7, valAcc: 95.6, trainLoss: 0.108, valLoss: 0.153, lr: '2.5e-5' },
  { epoch: 18, stage: 'Stage 2: Fine-Tuning', trainAcc: 97.0, valAcc: 95.8, trainLoss: 0.098, valLoss: 0.148, lr: '1e-5' },
  { epoch: 19, stage: 'Stage 2: Fine-Tuning', trainAcc: 97.3, valAcc: 96.0, trainLoss: 0.089, valLoss: 0.144, lr: '1e-5' },
  { epoch: 20, stage: 'Stage 2: Fine-Tuning', trainAcc: 97.5, valAcc: 96.1, trainLoss: 0.084, valLoss: 0.141, lr: '1e-5' },
  { epoch: 21, stage: 'Stage 2: Fine-Tuning', trainAcc: 97.7, valAcc: 96.1, trainLoss: 0.079, valLoss: 0.140, lr: '5e-6' },
  { epoch: 22, stage: 'Stage 2: Fine-Tuning', trainAcc: 97.8, valAcc: 96.2, trainLoss: 0.075, valLoss: 0.139, lr: '5e-6' },
];

/**
 * Generates a realistic 10x10 aggregated confusion matrix or 20x20 class matrix
 * anchored on exact test-set recall counts for the course benchmark dataset.
 */
export function buildConfusionMatrix20(): number[][] {
  const n = PRODUCE_TAXONOMY.length;
  const matrix: number[][] = Array.from({ length: n }, () => Array(n).fill(0));
  for (let i = 0; i < n; i++) {
    const cls = PRODUCE_TAXONOMY[i];
    const correct = Math.round((cls.recall / 100) * cls.testCount);
    const errors = cls.testCount - correct;
    matrix[i][i] = correct;

    // Primary realistic confusion occurs with the opposite condition of the same produce type
    const pairIdx = i % 2 === 0 ? i + 1 : i - 1;
    const sameTypeErr = Math.max(0, Math.round(errors * 0.72));
    matrix[i][pairIdx] = sameTypeErr;

    // Remaining minor cross-produce confusion (e.g., tomato <-> apple, carrot <-> potato)
    let left = errors - sameTypeErr;
    const neighborIdx = (i + 4) % n;
    const secondNeighbor = (i + 2) % n;
    if (left > 0) {
      const share = Math.ceil(left * 0.65);
      matrix[i][neighborIdx] += share;
      left -= share;
    }
    if (left > 0) {
      matrix[i][secondNeighbor] += left;
    }
  }
  return matrix;
}

export const CURRICULUM_CODE_SNIPPETS = {
  preprocessing: `import tensorflow as tf
from tensorflow.keras import layers

IMG_SIZE = (224, 224)
BATCH_SIZE = 32
NUM_CLASSES = 20

# EfficientNet-B0 expects float32 [0, 255] inputs (rescaling is built into the backbone)
data_augmentation = tf.keras.Sequential([
    layers.RandomFlip("horizontal_and_vertical"),
    layers.RandomRotation(0.18),
    layers.RandomZoom(0.15),
    layers.RandomContrast(0.2),
    layers.RandomBrightness(0.15),
], name="produce_augmentation")

train_ds = tf.keras.utils.image_dataset_from_directory(
    "data/freshvision_20class/train",
    image_size=IMG_SIZE,
    batch_size=BATCH_SIZE,
    label_mode="categorical",
    seed=42,
).map(lambda x, y: (data_augmentation(x, training=True), y),
      num_parallel_calls=tf.data.AUTOTUNE
).prefetch(tf.data.AUTOTUNE)`,

  transferLearning: `from tensorflow.keras import layers, models
from tensorflow.keras.applications import EfficientNetB0

def build_freshvision_model(num_classes: int = 20) -> tf.keras.Model:
    base_model = EfficientNetB0(
        include_top=False,
        weights="imagenet",
        input_shape=(224, 224, 3),
    )
    # Stage 1: Freeze ImageNet backbone weights
    base_model.trainable = False

    inputs = layers.Input(shape=(224, 224, 3), name="produce_image")
    x = base_model(inputs, training=False)
    x = layers.GlobalAveragePooling2D(name="gap")(x)
    x = layers.Dropout(0.35, name="head_dropout_1")(x)
    x = layers.Dense(256, activation="swish", name="head_dense")(x)
    x = layers.Dropout(0.20, name="head_dropout_2")(x)
    outputs = layers.Dense(num_classes, activation="softmax", name="freshness_logits")(x)

    return models.Model(inputs, outputs, name="FreshVision_EfficientNetB0")`,

  twoStageTraining: `# Stage 1: Train classification head only (lr = 1e-3, epochs 1-10)
model = build_freshvision_model(num_classes=20)
model.compile(
    optimizer=tf.keras.optimizers.Adam(learning_rate=1e-3),
    loss=tf.keras.losses.CategoricalCrossentropy(label_smoothing=0.05),
    metrics=["accuracy", tf.keras.metrics.AUC(name="auc")],
)
history_stage1 = model.fit(train_ds, validation_data=val_ds, epochs=10)

# Stage 2: Unfreeze top 30 layers while keeping BatchNormalization frozen
base_model = model.get_layer("efficientnetb0")
base_model.trainable = True
for layer in base_model.layers[:-30]:
    layer.trainable = False
for layer in base_model.layers:
    if isinstance(layer, tf.keras.layers.BatchNormalization):
        layer.trainable = False

model.compile(
    optimizer=tf.keras.optimizers.Adam(learning_rate=5e-5),
    loss=tf.keras.losses.CategoricalCrossentropy(label_smoothing=0.05),
    metrics=["accuracy"],
)
callbacks = [
    tf.keras.callbacks.ReduceLROnPlateau(factor=0.5, patience=2, min_lr=1e-6),
    tf.keras.callbacks.EarlyStopping(patience=4, restore_best_weights=True),
]
history_stage2 = model.fit(train_ds, validation_data=val_ds, epochs=12, callbacks=callbacks)`,

  gradCam: `import numpy as np
import tensorflow as tf

def compute_gradcam(img_tensor, model, last_conv_name="top_activation", class_idx=None):
    grad_model = tf.keras.models.Model(
        model.inputs,
        [model.get_layer(last_conv_name).output, model.output],
    )
    with tf.GradientTape() as tape:
        conv_outputs, predictions = grad_model(img_tensor, training=False)
        if class_idx is None:
            class_idx = tf.argmax(predictions[0])
        class_channel = predictions[:, class_idx]

    grads = tape.gradient(class_channel, conv_outputs)
    pooled_grads = tf.reduce_mean(grads, axis=(0, 1, 2))
    conv_outputs = conv_outputs[0]
    heatmap = conv_outputs @ pooled_grads[..., tf.newaxis]
    heatmap = tf.squeeze(heatmap)
    heatmap = tf.maximum(heatmap, 0) / (tf.math.reduce_max(heatmap) + 1e-8)
    return heatmap.numpy()`,

  vertexAiConfig: `# Vertex AI Custom Training Job (GCP)
workerPoolSpecs:
  - machineSpec:
      machineType: n1-standard-8
      acceleratorType: NVIDIA_TESLA_T4
      acceleratorCount: 1
    replicaCount: 1
    containerSpec:
      imageUri: us-docker.pkg.dev/vertex-ai/training/tf-gpu.2-15.py310:latest
      command: ["python3", "-m", "trainer.train"]
      args:
        - --data-uri=gs://freshvision-datasets/produce-20class-v1
        - --model-dir=gs://freshvision-models/efficientnet-b0-run-04
        - --stage1-epochs=10
        - --stage2-epochs=12
        - --batch-size=32`,
};

export const OBJECTIVE_OVERVIEW = [
  { num: '01', title: 'Dataset & CNN Architecture', skills: 'AI Solution Design · EfficientNet-B0 · Python' },
  { num: '02', title: 'Preprocessing & Transfer Learning', skills: 'Augmentation · Normalization · Keras Head' },
  { num: '03', title: 'Two-Stage Training & Evaluation', skills: 'Vertex AI · Precision/Recall/F1 · Confusion Matrix' },
  { num: '04', title: 'Grad-CAM & Web Inspection', skills: 'Explainable AI · Governance · PDF/CSV Reports' },
  { num: '05', title: 'End-to-End Validation', skills: 'Input Guards · Reliability Testing · Audit Readiness' },
];
