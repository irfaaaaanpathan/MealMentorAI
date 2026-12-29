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
 * GET /api/meals?date=YYYY-MM-DD — Get meals for a specific date
 */
export async function getMeals(req, res) {
  try {
    const date = req.query.date || new Date().toISOString().split('T')[0];
    const meals = await MealModel.getMealsByDate(req.user.id, date);

    // Calculate day totals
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
 * GET /api/meals/history?limit=30&offset=0 — Get meal history
 */
export async function getMealHistory(req, res) {
  try {
    const limit = Math.min(parseInt(req.query.limit) || 30, 100);
    const offset = parseInt(req.query.offset) || 0;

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
  return {
    id: meal.id,
    mealType: meal.meal_type,
    name: meal.name,
    imageUrl: meal.image_url,
    servingSize: meal.serving_size,
    confidence: meal.confidence,
    notes: meal.notes,
    loggedAt: meal.logged_at,
    items: meal.items || [],
  };
}
