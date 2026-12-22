export interface LabSample {
  id: string;
  label: string;
  produceType: string;
  expectedClass: 'Fresh' | 'Rotten';
  imageUrl: string;
  fileName: string;
  batchCode: string;
  description: string;
}

export const LAB_SAMPLES: LabSample[] = [
  {
    id: 'apple-fresh',
    label: 'Fresh Apple',
    produceType: 'Apple',
    expectedClass: 'Fresh',
    imageUrl: '/src/assets/images/sample_apple_fresh_1797933464818.jpg',
    fileName: 'sample_apple_fresh.jpg',
    batchCode: 'LOT-APL-104',
    description: 'Firm Honeycrisp specimen with intact stem and smooth lenticel skin.',
  },
  {
    id: 'apple-rotten',
    label: 'Rotten Apple',
    produceType: 'Apple',
    expectedClass: 'Rotten',
    imageUrl: '/src/assets/images/sample_apple_rotten_1797933465926.jpg',
    fileName: 'sample_apple_rotten.jpg',
    batchCode: 'LOT-APL-104',
    description: 'Sunken brown rot lesions with surface fungal mold near the stem cavity.',
  },
  {
    id: 'banana-fresh',
    label: 'Fresh Banana',
    produceType: 'Banana',
    expectedClass: 'Fresh',
    imageUrl: '/src/assets/images/sample_banana_fresh_1797933465980.jpg',
    fileName: 'sample_banana_fresh.jpg',
    batchCode: 'LOT-BAN-219',
    description: 'Bright yellow ripe peel with green stem tips and zero bruising.',
  },
  {
    id: 'banana-rotten',
    label: 'Rotten Banana',
    produceType: 'Banana',
    expectedClass: 'Rotten',
    imageUrl: '/src/assets/images/sample_banana_rotten_1797933466004.jpg',
    fileName: 'sample_banana_rotten.jpg',
    batchCode: 'LOT-BAN-219',
    description: 'Severe necrotic darkening, split softened peel, and blackened stem rot.',
  },
  {
    id: 'tomato-fresh',
    label: 'Fresh Tomato',
    produceType: 'Tomato',
    expectedClass: 'Fresh',
    imageUrl: '/src/assets/images/sample_tomato_fresh_1797933464880.jpg',
    fileName: 'sample_tomato_fresh.jpg',
    batchCode: 'LOT-TOM-307',
    description: 'Plump glossy red tomato with intact green calyx and unblemished skin.',
  },
  {
    id: 'tomato-rotten',
    label: 'Rotten Tomato',
    produceType: 'Tomato',
    expectedClass: 'Rotten',
    imageUrl: '/src/assets/images/sample_tomato_rotten_1797933468492.jpg',
    fileName: 'sample_tomato_rotten.jpg',
    batchCode: 'LOT-TOM-307',
    description: 'Collapsed wrinkled skin with wet soft rot and fuzzy gray mold patches.',
  },
];
