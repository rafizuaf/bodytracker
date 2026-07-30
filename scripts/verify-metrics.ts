import { deriveBmi, deriveFfmi, deriveWhR } from "../lib/metrics/derive";
import { parseDeviceText } from "../lib/metrics/parse-device-text";
import { validateMassBalance } from "../lib/metrics/validate";

const bmi = deriveBmi(57.2, 163.1);
const ffmi = deriveFfmi(49, 163.1);
const whr = deriveWhR(75.2, 87.9);

console.log("Derived:", { bmi, ffmi, whr });
console.log(
  "Expected ≈",
  { bmi: 21.5, ffmi: 18.4, whr: 0.86 },
  "match:",
  bmi === 21.5 && ffmi === 18.4 && whr === 0.86,
);

const sample = `date: 29 July 2026
weight: 57.2kg
fat free mass: 49.0kg
BMI: 21.5
FFMI 18.4
body fat %: 14.3
Skeletal muscle mass: 26.4kg
visceral fat index: 6
basal metabolic rate: 1429kcal
body fat mass: 8.2kg
soft lean mass: 45.7kg
protein: 10.2kg
total body water: 35.6kg
mineral: 3.3kg
total energy expenditure: 2286kcal
waist hip ratio: 0.86
left upper arm: 27.6cm
right upper arm: 27.8cm
shoulder width: 45.26cm
chest: 91.1cm
waist: 75.2cm
hip: 87.9cm
left thigh: 47.4cm
right thigh: 48.2cm`;

const parsed = parseDeviceText(sample);
console.log(
  "Parsed metrics:",
  Object.keys(parsed.metrics).length,
  "date:",
  parsed.date,
  "unmatched:",
  parsed.unmatched,
);

const warnings = validateMassBalance(
  {
    weightKg: 57.2,
    fatFreeMassKg: 49,
    bodyFatMassKg: 8.2,
    softLeanMassKg: 45.7,
    mineralKg: 3.3,
    totalBodyWaterKg: 35.6,
    proteinKg: 10.2,
    bodyFatPct: 14.3,
  },
  { waistCm: 75.2, hipCm: 87.9, waistHipRatio: 0.86 },
);
console.log("Validation warnings:", warnings.length ? warnings : "none");
