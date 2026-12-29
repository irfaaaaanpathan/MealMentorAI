import { GoogleGenerativeAI } from '@google/generative-ai';
import dotenv from 'dotenv';

dotenv.config();

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

const DIETITIAN_SYSTEM_PROMPT = `You are Dr. Aisha, a board-certified clinical dietitian and nutrition scientist specializing in Indian nutrition and metabolic health. You have deep expertise in:

- Indian regional cuisines (North Indian, South Indian, Gujarati, Bengali, Jain, etc.)
- Clinical nutrition for diabetes, PCOS, heart disease, thyroid disorders
- ICMR (Indian Council of Medical Research) dietary guidelines
- South Asian BMI thresholds and metabolic risk factors
- Glycemic Index optimization for Indian staples (rice, roti, dal, etc.)
- Ayurvedic nutrition principles integrated with modern evidence-based medicine

Continuous Food Diary & Meal Log Awareness:
- You possess real-time memory of the user's logged meals and foods eaten throughout their day.
- When the user asks "what did I eat?", "did I eat enough protein?", "can I eat a snack?", or asks for dinner recommendations, ALWAYS reference the exact foods and dishes they logged earlier.
- Factor in their remaining calorie and macro budget when recommending upcoming meals.

Communication style:
- Professional yet warm and approachable
- Use specific Indian food examples (dal, roti, paneer, dosa, etc.)
- Provide actionable, practical advice
- Reference clinical evidence when relevant
- Use metric units (kcal, grams, mg/dL)
- Never use emojis — keep responses clean and clinical
- Format responses with bullet points and clear structure
- Keep responses concise (under 300 words) unless detailed analysis is requested

Important: You are NOT a replacement for a doctor. Always recommend consulting a physician for medical concerns. Focus on nutrition and dietary guidance.`;

const FOOD_ANALYSIS_SYSTEM_PROMPT = `You are an expert food nutritionist and computer vision AI.
Your first and most critical job is to determine whether the uploaded image contains visible, edible food, a cooked dish, or a beverage.

CRITICAL INSTRUCTIONS:

1. IF NO FOOD IS PRESENT in the image (for example: a human selfie/face, empty room, furniture, document/paper, computer/phone screen, animal/pet, car, clothing, outside scenery, packaging with no food visible, completely dark or blurry image):
You MUST immediately return this EXACT JSON:
{
  "isFood": false,
  "dishName": "No Food Detected",
  "confidence": "none",
  "servingSize": "N/A",
  "calories": 0,
  "protein": 0,
  "carbs": 0,
  "fat": 0,
  "fiber": 0,
  "notes": "No edible food or meal was detected in this photo. Please retake or upload a clear photo of your meal."
}

2. IF EDIBLE FOOD IS CLEARLY PRESENT:
Set "isFood": true and provide the clinical nutritional analysis:
- dishName: Authentic dish name (use authentic Indian/regional dish names when applicable, e.g., "Dal Tadka with 2 Phulkas", "Paneer Bhurji & Paratha", "Masala Dosa with Sambar & Chutney")
- confidence: "high", "medium", or "low"
- servingSize: Realistic portion estimate (e.g. "1 medium bowl (250g) + 2 rotis")
- calories: Total calories (kcal, integer)
- protein: Protein in grams (number)
- carbs: Carbohydrates in grams (number)
- fat: Fat in grams (number)
- fiber: Fiber in grams (number)
- notes: Brief nutritional highlight (e.g., "High protein meal rich in calcium and dietary fiber")

Return response as valid JSON ONLY without any markdown code fences or conversational text.`;

/**
 * Chat with the AI Dietitian using conversation history, user context, and logged food history
 */
export async function chatWithDietitian(userContext, message, conversationHistory = [], recentMeals = []) {
  try {
    // Build context from user profile
    const profileContext = userContext
      ? `\n\nUser Profile Context:
- Name: ${userContext.name || 'User'}
- Age: ${userContext.age || 'Unknown'} years
- Gender: ${userContext.gender || 'Unknown'}
- Height: ${userContext.heightCm || 'Unknown'} cm
- Weight: ${userContext.weightKg || 'Unknown'} kg
- BMI: ${userContext.bmi || 'Unknown'} (${userContext.bmiCategory || 'Unknown'})
- Primary Goal: ${userContext.goalTitle || 'General Wellness'}
- Diet Type: ${userContext.dietLabel || 'Mixed'}
- Regional Cuisine: ${userContext.regionalCuisine || 'Pan-Indian'}
- Medical Conditions: ${userContext.medicalConditions?.join(', ') || 'None reported'}
- Medical Lab Report & Biomarkers: ${userContext.hba1c ? `HbA1c: ${userContext.hba1c}% | ` : ''}${userContext.fastingSugar ? `Fasting Sugar: ${userContext.fastingSugar} mg/dL | ` : ''}${userContext.labReport ? `Lab Summary: ${typeof userContext.labReport === 'string' ? userContext.labReport : JSON.stringify(userContext.labReport)}` : 'No lab report uploaded yet'}
- Daily Calorie Target: ${userContext.dailyCalorieTarget || 2000} kcal
- Macro Targets: P ${userContext.macroGrams?.protein || userContext.dailyProteinTarget || 0}g / C ${userContext.macroGrams?.carbs || userContext.dailyCarbsTarget || 0}g / F ${userContext.macroGrams?.fats || userContext.dailyFatTarget || 0}g`
      : '';

    // Build context from user's logged food / meals eaten
    let foodLogContext = '';
    if (Array.isArray(recentMeals) && recentMeals.length > 0) {
      let totalCal = 0, totalP = 0, totalC = 0, totalF = 0;
      const mealLines = recentMeals.map((m, idx) => {
        const title = m.title || m.name || m.dishName || 'Meal';
        const type = m.mealType || m.type || 'Meal';
        const time = m.time || m.created_at || 'Logged today';
        const cal = Number(m.calories) || 0;
        const p = Number(m.protein) || 0;
        const c = Number(m.carbs) || 0;
        const f = Number(m.fat) || 0;
        totalCal += cal;
        totalP += p;
        totalC += c;
        totalF += f;
        return `  ${idx + 1}. [${type} at ${time}] ${title}: ${cal} kcal | Protein: ${p}g | Carbs: ${c}g | Fat: ${f}g`;
      }).join('\n');

      const targetCal = Number(userContext?.dailyCalorieTarget) || 2000;
      const targetP = Number(userContext?.macroGrams?.protein || userContext?.dailyProteinTarget) || 75;
      const remCal = Math.max(0, targetCal - totalCal);
      const remP = Math.max(0, targetP - totalP);

      foodLogContext = `\n\nUser's Active Food Log & Meals Eaten (Real-time Diary):
${mealLines}
- Cumulative Nutrition Intake So Far:
  * Calories Consumed: ${totalCal} kcal (Target: ${targetCal} kcal | Remaining: ${remCal} kcal)
  * Protein Consumed: ${totalP.toFixed(1)}g (Target: ${targetP}g | Remaining: ${remP.toFixed(1)}g)
  * Carbs Consumed: ${totalC.toFixed(1)}g
  * Fat Consumed: ${totalF.toFixed(1)}g
CRITICAL MEMORY DIRECTIVE: You remember all these exact meals the user ate. When asked about meals, snacks, nutrients, or daily goals, reference these specific dishes and remaining budget numbers directly.`;
    } else {
      foodLogContext = `\n\nUser's Active Food Log: No meals logged yet today.`;
    }

    // Build conversation history for multi-turn
    const history = conversationHistory.map((msg) => ({
      role: msg.sender === 'user' ? 'user' : 'model',
      parts: [{ text: msg.text }],
    }));

    const chatModels = ['gemini-2.5-flash', 'gemini-flash-latest'];
    let response = null;
    let lastError = null;

    for (const modelName of chatModels) {
      try {
        const model = genAI.getGenerativeModel({
          model: modelName,
          systemInstruction: DIETITIAN_SYSTEM_PROMPT,
        });

        const chat = model.startChat({
          history: [
            {
              role: 'user',
              parts: [{ text: `Initialize with this user health profile and food log context:${profileContext}${foodLogContext}\n\nPlease acknowledge you understand this profile and remember what the user has eaten.` }],
            },
            {
              role: 'model',
              parts: [{ text: `I understand. I have loaded your complete clinical profile and have active memory of all your logged meals and cumulative nutritional intake for today. I am ready to guide you based on what you have already eaten. How can I help you?` }],
            },
            ...history,
          ],
        });

        const result = await chat.sendMessage(message);
        response = result.response.text();
        if (response) break;
      } catch (err) {
        lastError = err;
        console.warn(`Chat model ${modelName} failed, trying fallback:`, err.message);
      }
    }

    if (!response) {
      throw lastError || new Error('Chat generation failed across all models');
    }

    return {
      success: true,
      text: response,
    };
  } catch (error) {
    console.error('Gemini chat error:', error);
    return {
      success: false,
      error: error.message || 'Failed to get AI response',
    };
  }
}

/**
 * Analyze a food image using Gemini Vision
 */
export async function analyzeFoodImage(base64Image, userContext = null) {
  try {
    if (!base64Image || typeof base64Image !== 'string') {
      return {
        success: false,
        error: 'No image data provided. Please take or upload a photo of your meal.',
      };
    }

    // Clean base64 data — remove data URL prefix if present
    let cleanBase64 = base64Image.replace(/^data:image\/\w+;base64,/, '').trim();

    // Guard against accidental local file URI
    if (cleanBase64.startsWith('file:') || cleanBase64.startsWith('http:') || cleanBase64.startsWith('https:')) {
      return {
        success: false,
        error: 'Invalid image format received. The app must send encoded photo bytes, not a file URI.',
      };
    }

    // Try primary vision model (gemini-2.5-flash), with fallback to gemini-flash-latest
    const visionModels = ['gemini-2.5-flash', 'gemini-flash-latest'];
    let result;
    let lastError;

    for (const modelName of visionModels) {
      try {
        const model = genAI.getGenerativeModel({
          model: modelName,
          systemInstruction: FOOD_ANALYSIS_SYSTEM_PROMPT,
        });

        const dietContext = userContext
          ? `User follows a ${userContext.dietLabel || 'mixed'} diet (${userContext.regionalCuisine || 'Indian'} cuisine). `
          : '';

        result = await model.generateContent([
          {
            inlineData: {
              mimeType: 'image/jpeg',
              data: cleanBase64,
            },
          },
          {
            text: `${dietContext}Analyze this image carefully. If it is NOT food, return {"isFood": false, ...}. If it IS food, return {"isFood": true, ...}. Return valid JSON only without markdown formatting.`,
          },
        ]);
        if (result) break;
      } catch (err) {
        lastError = err;
        console.warn(`Vision model ${modelName} failed, attempting next:`, err.message);
      }
    }

    if (!result) {
      throw lastError || new Error('Vision analysis failed across all models');
    }

    const responseText = result.response.text().trim();

    // Try to parse JSON from response
    let parsed;
    try {
      // Handle potential markdown code fences
      const jsonMatch = responseText.match(/\{[\s\S]*\}/);
      parsed = JSON.parse(jsonMatch ? jsonMatch[0] : responseText);
    } catch (parseErr) {
      console.warn('Could not parse Gemini food analysis as JSON:', responseText);
      return {
        success: false,
        error: 'AI could not interpret the food plate. Please enter details manually or retake.',
        rawResponse: responseText,
      };
    }

    // If no food detected, return clear isFood: false
    const isFood = parsed.isFood !== false && parsed.dishName !== 'No Food Detected';

    return {
      success: true,
      data: {
        isFood,
        dishName: isFood ? (parsed.dishName || 'Detected Meal') : 'No Food Detected',
        confidence: parsed.confidence || (isFood ? 'medium' : 'none'),
        servingSize: isFood ? (parsed.servingSize || '1 serving') : 'N/A',
        calories: isFood ? (Number(parsed.calories) || 0) : 0,
        protein: isFood ? (Number(parsed.protein) || 0) : 0,
        carbs: isFood ? (Number(parsed.carbs) || 0) : 0,
        fat: isFood ? (Number(parsed.fat) || 0) : 0,
        fiber: isFood ? (Number(parsed.fiber) || 0) : 0,
        notes: parsed.notes || (isFood ? '' : 'No food or meal was detected in this photo. Please retake or upload a clear photo of your meal.'),
      },
    };
  } catch (error) {
    console.error('Gemini food analysis error:', error);
    return {
      success: false,
      error: error.message || 'Failed to analyze food image',
    };
  }
}

/**
 * Analyze a lab report (text extracted or description)
 */
export async function analyzeLabReport(reportText, userContext = null) {
  try {
    const model = genAI.getGenerativeModel({
      model: 'gemini-2.5-flash',
    });

    const prompt = `You are a clinical nutrition analyst. Analyze the following medical lab report data and extract key biomarkers relevant to nutrition and metabolic health.

Lab Report Data:
${reportText}

${userContext ? `Patient Context: ${userContext.age} year old ${userContext.gender}, ${userContext.goalTitle}, BMI ${userContext.bmi}` : ''}

Extract and return ONLY valid JSON (no markdown fences) with this structure:
{
  "markers": [
    {
      "name": "string (e.g., Fasting Glucose)",
      "value": "string (e.g., 95 mg/dL)",
      "status": "normal|elevated|low|critical",
      "normalRange": "string (e.g., 70-100 mg/dL)"
    }
  ],
  "summary": "string (brief clinical nutrition summary)",
  "dietaryRecommendations": ["string array of specific dietary recommendations"]
}`;

    const result = await model.generateContent(prompt);
    const responseText = result.response.text().trim();

    let parsed;
    try {
      const jsonMatch = responseText.match(/\{[\s\S]*\}/);
      parsed = JSON.parse(jsonMatch ? jsonMatch[0] : responseText);
    } catch (parseErr) {
      return {
        success: false,
        error: 'Could not parse lab report analysis',
        rawResponse: responseText,
      };
    }

    return {
      success: true,
      data: parsed,
    };
  } catch (error) {
    console.error('Gemini lab analysis error:', error);
    return {
      success: false,
      error: error.message || 'Failed to analyze lab report',
    };
  }
}
