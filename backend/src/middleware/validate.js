import Joi from 'joi';

/**
 * Express middleware factory for Joi request body validation.
 * @param {Joi.ObjectSchema} schema - Joi validation schema
 * @returns {Function} Express middleware
 */
export function validateBody(schema) {
  return (req, res, next) => {
    const { error, value } = schema.validate(req.body, {
      abortEarly: false,
      stripUnknown: true,
    });

    if (error) {
      const messages = error.details.map((d) => d.message);
      return res.status(400).json({
        error: 'Validation failed',
        details: messages,
      });
    }

    req.body = value; // Use sanitized/validated body
    next();
  };
}

// --- Validation Schemas ---

export const registerSchema = Joi.object({
  fullName: Joi.string().min(2).max(100).required().label('Full Name'),
  email: Joi.string().email().required().label('Email'),
  phone: Joi.string().allow('', null).max(20).label('Phone'),
  password: Joi.string().min(6).max(128).required().label('Password'),
});

export const loginSchema = Joi.object({
  email: Joi.string().email().required().label('Email'),
  password: Joi.string().required().label('Password'),
});

export const profileUpdateSchema = Joi.object({
  fullName: Joi.string().min(1).max(150).label('Full Name'),
  phone: Joi.string().allow('', null).max(20).label('Phone'),
  age: Joi.number().min(5).max(120).label('Age'),
  gender: Joi.string().valid('male', 'female', 'other').label('Gender'),
  heightCm: Joi.number().min(50).max(300).label('Height'),
  weightKg: Joi.number().min(20).max(500).label('Weight'),
  targetWeightKg: Joi.number().min(20).max(500).label('Target Weight'),
  bmi: Joi.number().min(5).max(100).optional(),
  bmiCategory: Joi.string().max(80).allow('', null).optional(),
  healthGoal: Joi.string().max(80).optional(),
  primaryGoal: Joi.string().max(80).optional(),
  goalTitle: Joi.string().max(150).optional(),
  activityLevel: Joi.string().max(50).optional(),
  regionalDiet: Joi.string().max(80).optional(),
  regionalCuisine: Joi.string().max(80).optional(),
  dietType: Joi.string().max(50).optional(),
  dietLabel: Joi.string().max(80).optional(),
  medicalConditions: Joi.array().items(Joi.string()).label('Medical Conditions'),
  allergies: Joi.array().items(Joi.string()).label('Allergies'),
  dailyCalorieTarget: Joi.number().min(500).max(10000).optional(),
  dailyProteinTarget: Joi.number().min(0).max(1000).optional(),
  dailyCarbsTarget: Joi.number().min(0).max(2000).optional(),
  dailyFatTarget: Joi.number().min(0).max(1000).optional(),
  macroGrams: Joi.object().optional(),
  clinicalToggles: Joi.object().optional(),
  uploadedPdf: Joi.object().allow(null).optional(),
  photoURL: Joi.string().allow('', null).optional(),
  onboardingCompleted: Joi.boolean().optional(),
  hasCompletedOnboarding: Joi.boolean().optional(),
  startWeightKg: Joi.number().optional(),
  lastGoalsUpdated: Joi.string().optional(),
  updatedAt: Joi.string().optional(),
});

export const mealLogSchema = Joi.object({
  externalId: Joi.string().max(128).allow('', null).optional(),
  mealType: Joi.string().valid('breakfast', 'lunch', 'dinner', 'snack', 'Breakfast', 'Lunch', 'Dinner', 'Snack').required().label('Meal Type'),
  name: Joi.string().min(1).max(255).required().label('Meal Name'),
  imageUrl: Joi.string().allow('', null).optional().label('Image URL'),
  servingSize: Joi.string().max(50).default('1 serving').label('Serving Size'),
  confidence: Joi.string().valid('high', 'medium', 'low').default('medium').label('Confidence'),
  notes: Joi.string().allow('', null).max(500).label('Notes'),
  date: Joi.string().pattern(/^\d{4}-\d{2}-\d{2}$/).optional(),
  time: Joi.string().max(30).allow('', null).optional(),
  items: Joi.array().items(
    Joi.object({
      foodName: Joi.string().min(1).max(255).required(),
      calories: Joi.number().min(0).required(),
      protein: Joi.number().min(0).required(),
      carbs: Joi.number().min(0).required(),
      fat: Joi.number().min(0).required(),
      fiber: Joi.number().min(0).default(0),
      vitamins: Joi.object().default({}),
      minerals: Joi.object().default({}),
    })
  ).min(1).required().label('Nutrition Items'),
});

export const waterLogSchema = Joi.object({
  glasses: Joi.number().integer().min(0).max(20).required().label('Glasses'),
  date: Joi.string().isoDate().optional().label('Date'),
});

export const chatMessageSchema = Joi.object({
  message: Joi.string().min(1).max(2000).required().label('Message'),
  userContext: Joi.object().allow(null).optional(),
  conversationHistory: Joi.array().items(
    Joi.object({
      sender: Joi.string().valid('user', 'ai').required(),
      text: Joi.string().required(),
    })
  ).optional().default([]),
});
