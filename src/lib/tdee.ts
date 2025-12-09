import { db } from '@/lib/db'

export interface TDEECalculation {
  bmr: number
  tdee: number
  calorieTarget: number
  proteinTarget: number
  carbTarget: number
  fatTarget: number
}

export function calculateTDEE(
  weight: number,
  height: number,
  age: number,
  gender: string,
  activityLevel: string,
  goal: string
): TDEECalculation {
  // Mifflin-St Jeor equation for BMR
  let bmr: number
  if (gender.toLowerCase() === 'male') {
    bmr = 10 * weight + 6.25 * height - 5 * age + 5
  } else {
    bmr = 10 * weight + 6.25 * height - 5 * age - 161
  }

  // Activity multipliers
  const activityMultipliers = {
    sedentary: 1.2,
    light: 1.375,
    moderate: 1.55,
    intense: 1.725
  }

  const activityMultiplier = activityMultipliers[activityLevel as keyof typeof activityMultipliers] || 1.2
  const tdee = bmr * activityMultiplier

  // Adjust based on goal
  let calorieTarget: number
  switch (goal) {
    case 'lose_weight':
      calorieTarget = tdee * 0.85 // 15% deficit
      break
    case 'gain_muscle':
      calorieTarget = tdee * 1.1 // 10% surplus
      break
    default:
      calorieTarget = tdee // maintain
  }

  // Macro distribution (40% protein, 40% carbs, 20% fats for muscle gain)
  let proteinRatio = 0.3
  let carbRatio = 0.4
  let fatRatio = 0.3

  if (goal === 'lose_weight') {
    proteinRatio = 0.4 // Higher protein for weight loss
    carbRatio = 0.3
    fatRatio = 0.3
  }

  const proteinTarget = (calorieTarget * proteinRatio) / 4 // 4 calories per gram
  const carbTarget = (calorieTarget * carbRatio) / 4 // 4 calories per gram
  const fatTarget = (calorieTarget * fatRatio) / 9 // 9 calories per gram

  return {
    bmr,
    tdee,
    calorieTarget,
    proteinTarget,
    carbTarget,
    fatTarget
  }
}