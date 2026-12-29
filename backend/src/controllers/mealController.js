import * as MealModel from '../models/mealModel.js';

/**
 * POST /api/meals — Log a new meal
 */
export async function logMeal(req, res) {
  try {
    const meal = await MealModel.createMeal(req.user.id, req.body);

    res.status(201).json({
      success: true,
      message: 'Meal logged successfully',
      meal: formatMeal(meal),
    });
  } catch (error) {
    console.error('Log meal error:', error);
    res.status(500).json({ error: 'Failed to log meal' });
  }
}

/**
 * PUT /api/meals/:id — Update an existing logged meal
 */
export async function updateMealHandler(req, res) {
  try {
    const meal = await MealModel.updateMeal(req.user.id, req.params.id, req.body);
    if (!meal) {
      return res.status(404).json({ error: 'Meal not found' });
    }
    res.json({
      success: true,
      message: 'Meal updated successfully',
      meal: formatMeal(meal),
    });
  } catch (error) {
    console.error('Update meal error:', error);
    res.status(500).json({ error: 'Failed to update meal' });
  }
}

/**
 * GET /api/meals?date=YYYY-MM-DD — Get meals for a specific date
 */
export async function getMeals(req, res) {
  try {
    const date = req.query.date || new Date().toISOString().split('T')[0];
    const meals = await MealModel.getMealsByDate(req.user.id, date);

    let totalCalories = 0, totalProtein = 0, totalCarbs = 0, totalFat = 0;
    meals.forEach((m) => {
      if (m.items) {
        m.items.forEach((item) => {
          totalCalories += Number(item.calories || 0);
          totalProtein += Number(item.protein || 0);
          totalCarbs += Number(item.carbs || 0);
          totalFat += Number(item.fat || 0);
        });
      }
    });

    res.json({
      success: true,
      date,
      totals: {
        calories: totalCalories,
        protein: parseFloat(totalProtein.toFixed(1)),
        carbs: parseFloat(totalCarbs.toFixed(1)),
        fat: parseFloat(totalFat.toFixed(1)),
      },
      meals: meals.map(formatMeal),
    });
  } catch (error) {
    console.error('Get meals error:', error);
    res.status(500).json({ error: 'Failed to fetch meals' });
  }
}

/**
 * GET /api/meals/history?limit=100&offset=0 — Get meal history
 */
export async function getMealHistory(req, res) {
  try {
    const limit = Math.min(parseInt(req.query.limit, 10) || 100, 200);
    const offset = parseInt(req.query.offset, 10) || 0;

    const meals = await MealModel.getMealHistory(req.user.id, limit, offset);

    res.json({
      success: true,
      count: meals.length,
      meals: meals.map(formatMeal),
    });
  } catch (error) {
    console.error('Get meal history error:', error);
    res.status(500).json({ error: 'Failed to fetch meal history' });
  }
}

/**
 * DELETE /api/meals/:id — Delete a meal
 */
export async function deleteMealHandler(req, res) {
  try {
    const deleted = await MealModel.deleteMeal(req.user.id, req.params.id);
    if (!deleted) {
      return res.status(404).json({ error: 'Meal not found' });
    }

    res.json({
      success: true,
      message: 'Meal deleted successfully',
    });
  } catch (error) {
    console.error('Delete meal error:', error);
    res.status(500).json({ error: 'Failed to delete meal' });
  }
}

/**
 * Format a meal database row to API response.
 */
function formatMeal(meal) {
  const items = Array.isArray(meal.items) ? meal.items : [];
  const totals = items.reduce(
    (acc, item) => ({
      calories: acc.calories + Math.round(Number(item.calories) || 0),
      protein: acc.protein + (Number(item.protein) || 0),
      carbs: acc.carbs + (Number(item.carbs) || 0),
      fat: acc.fat + (Number(item.fat) || 0),
      fiber: acc.fiber + (Number(item.fiber) || 0),
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 }
  );

  const rawType = meal.meal_type || 'lunch';
  const mealType = rawType.charAt(0).toUpperCase() + rawType.slice(1);

  return {
    id: meal.id,
    externalId: meal.external_id || null,
    mealType,
    name: meal.name,
    imageUrl: meal.image_url,
    servingSize: meal.serving_size,
    confidence: meal.confidence,
    notes: meal.notes,
    date: meal.date_str || (meal.logged_at ? new Date(meal.logged_at).toISOString().split('T')[0] : null),
    time: meal.logged_time || null,
    loggedAt: meal.logged_at,
    totals,
    items,
  };
}
