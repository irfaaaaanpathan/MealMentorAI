import * as MealModel from '../models/mealModel.js';
import * as WaterModel from '../models/waterModel.js';

/**
 * GET /api/analytics/daily?date=YYYY-MM-DD — Get daily nutrition summary
 */
export async function getDailySummary(req, res) {
  try {
    const date = req.query.date || new Date().toISOString().split('T')[0];
    const summary = await MealModel.getDailySummary(req.user.id, date);
    const water = await WaterModel.getWaterLog(req.user.id, date);

    res.json({
      success: true,
      date,
      summary: summary
        ? {
            totalCalories: summary.total_calories,
            totalProtein: Number(summary.total_protein),
            totalCarbs: Number(summary.total_carbs),
            totalFat: Number(summary.total_fat),
            totalFiber: Number(summary.total_fiber || 0),
            mealsCount: summary.meals_count,
          }
        : {
            totalCalories: 0,
            totalProtein: 0,
            totalCarbs: 0,
            totalFat: 0,
            totalFiber: 0,
            mealsCount: 0,
          },
      water: {
        glasses: water.glasses || 0,
        targetGlasses: water.target_glasses || 8,
      },
    });
  } catch (error) {
    console.error('Get daily summary error:', error);
    res.status(500).json({ error: 'Failed to fetch daily summary' });
  }
}

/**
 * GET /api/analytics/trends?period=week|month|3months|6months — Get nutrition trends
 */
export async function getTrends(req, res) {
  try {
    const period = req.query.period || 'week';
    const endDate = new Date();
    const startDate = new Date();

    switch (period) {
      case 'week':
        startDate.setDate(endDate.getDate() - 7);
        break;
      case 'month':
        startDate.setMonth(endDate.getMonth() - 1);
        break;
      case '3months':
        startDate.setMonth(endDate.getMonth() - 3);
        break;
      case '6months':
        startDate.setMonth(endDate.getMonth() - 6);
        break;
      default:
        startDate.setDate(endDate.getDate() - 7);
    }

    const summaries = await MealModel.getDailySummaries(
      req.user.id,
      startDate.toISOString().split('T')[0],
      endDate.toISOString().split('T')[0]
    );

    // Calculate averages
    const totalDays = summaries.length || 1;
    const avgCalories = Math.round(summaries.reduce((s, d) => s + d.total_calories, 0) / totalDays);
    const avgProtein = parseFloat((summaries.reduce((s, d) => s + Number(d.total_protein), 0) / totalDays).toFixed(1));
    const avgCarbs = parseFloat((summaries.reduce((s, d) => s + Number(d.total_carbs), 0) / totalDays).toFixed(1));
    const avgFat = parseFloat((summaries.reduce((s, d) => s + Number(d.total_fat), 0) / totalDays).toFixed(1));

    res.json({
      success: true,
      period,
      startDate: startDate.toISOString().split('T')[0],
      endDate: endDate.toISOString().split('T')[0],
      averages: {
        calories: avgCalories,
        protein: avgProtein,
        carbs: avgCarbs,
        fat: avgFat,
      },
      dailyData: summaries.map((s) => ({
        date: s.date,
        calories: s.total_calories,
        protein: Number(s.total_protein),
        carbs: Number(s.total_carbs),
        fat: Number(s.total_fat),
        mealsCount: s.meals_count,
      })),
    });
  } catch (error) {
    console.error('Get trends error:', error);
    res.status(500).json({ error: 'Failed to fetch nutrition trends' });
  }
}

/**
 * GET /api/analytics/score — Calculate a nutrition score (0-100)
 */
export async function getNutritionScore(req, res) {
  try {
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(endDate.getDate() - 7);

    const summaries = await MealModel.getDailySummaries(
      req.user.id,
      startDate.toISOString().split('T')[0],
      endDate.toISOString().split('T')[0]
    );

    if (summaries.length === 0) {
      return res.json({
        success: true,
        score: 0,
        breakdown: {
          consistency: 0,
          macroBalance: 0,
          calorieAdherence: 0,
          mealFrequency: 0,
        },
        message: 'No data available for the past week. Start logging meals to see your score.',
      });
    }

    // Scoring: consistency (logged days), macro balance, calorie adherence, meal frequency
    const daysWithData = summaries.length;
    const consistency = Math.min(100, Math.round((daysWithData / 7) * 100));

    // Macro balance — how evenly split P/C/F are relative to targets
    const avgProtein = summaries.reduce((s, d) => s + Number(d.total_protein), 0) / daysWithData;
    const avgCarbs = summaries.reduce((s, d) => s + Number(d.total_carbs), 0) / daysWithData;
    const avgFat = summaries.reduce((s, d) => s + Number(d.total_fat), 0) / daysWithData;
    const totalMacroG = avgProtein + avgCarbs + avgFat || 1;
    const proteinPct = (avgProtein / totalMacroG) * 100;
    const carbsPct = (avgCarbs / totalMacroG) * 100;
    const fatPct = (avgFat / totalMacroG) * 100;
    // Ideal: ~30% protein, ~45% carbs, ~25% fat
    const macroDeviation = Math.abs(proteinPct - 30) + Math.abs(carbsPct - 45) + Math.abs(fatPct - 25);
    const macroBalance = Math.max(0, Math.round(100 - macroDeviation));

    // Calorie adherence — how close to 2000 kcal daily average
    const avgCal = summaries.reduce((s, d) => s + d.total_calories, 0) / daysWithData;
    const calDeviation = Math.abs(avgCal - 2000) / 2000;
    const calorieAdherence = Math.max(0, Math.round(100 - calDeviation * 100));

    // Meal frequency — average meals per day
    const avgMeals = summaries.reduce((s, d) => s + d.meals_count, 0) / daysWithData;
    const mealFrequency = Math.min(100, Math.round((avgMeals / 3) * 100));

    const score = Math.round(
      consistency * 0.25 + macroBalance * 0.30 + calorieAdherence * 0.25 + mealFrequency * 0.20
    );

    res.json({
      success: true,
      score: Math.min(100, Math.max(0, score)),
      breakdown: {
        consistency,
        macroBalance,
        calorieAdherence,
        mealFrequency,
      },
    });
  } catch (error) {
    console.error('Get nutrition score error:', error);
    res.status(500).json({ error: 'Failed to calculate nutrition score' });
  }
}
