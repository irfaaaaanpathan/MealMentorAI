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
  fullName: Joi.string().min(2).max(100).label('Full Name'),
  phone: Joi.string().allow('', null).max(20).label('Phone'),
  age: Joi.number().integer().min(10).max(120).label('Age'),
  gender: Joi.string().valid('male', 'female').label('Gender'),
  heightCm: Joi.number().min(50).max(300).label('Height'),
  weightKg: Joi.number().min(20).max(500).label('Weight'),
  targetWeightKg: Joi.number().min(20).max(500).label('Target Weight'),
  healthGoal: Joi.string().valid(
    'weight_loss', 'muscle_gain', 'diabetes_control', 'pcos', 'heart_health', 'general_wellness'
  ).label('Health Goal'),
  activityLevel: Joi.string().valid(
    'sedentary', 'lightly_active', 'moderately_active', 'very_active'
  ).label('Activity Level'),
  regionalDiet: Joi.string().valid(
    'north_indian', 'south_indian', 'gujarati', 'bengali', 'jain', 'continental'
  ).label('Regional Diet'),
  dietType: Joi.string().valid(
    'vegetarian', 'non_vegetarian', 'vegan', 'eggetarian'
  ).label('Diet Type'),
  medicalConditions: Joi.array().items(Joi.string()).label('Medical Conditions'),
  allergies: Joi.array().items(Joi.string()).label('Allergies'),
  onboardingCompleted: Joi.boolean().label('Onboarding Completed'),
});

export const mealLogSchema = Joi.object({
  mealType: Joi.string().valid('breakfast', 'lunch', 'dinner', 'snack').required().label('Meal Type'),
  name: Joi.string().min(1).max(255).required().label('Meal Name'),
  imageUrl: Joi.string().uri().allow('', null).label('Image URL'),
  servingSize: Joi.string().max(50).default('1 serving').label('Serving Size'),
  confidence: Joi.string().valid('high', 'medium', 'low').default('medium').label('Confidence'),
  notes: Joi.string().allow('', null).max(500).label('Notes'),
  items: Joi.array().items(
    Joi.object({
      foodName: Joi.string().min(1).max(255).required(),
      calories: Joi.number().integer().min(0).required(),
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
