import * as WaterModel from '../models/waterModel.js';

/**
 * GET /api/water?date=YYYY-MM-DD — Get water log for a date
 */
export async function getWaterLog(req, res) {
  try {
    const date = req.query.date || new Date().toISOString().split('T')[0];
    const log = await WaterModel.getWaterLog(req.user.id, date);

    res.json({
      success: true,
      water: {
        date,
        glasses: log.glasses || 0,
        targetGlasses: log.target_glasses || 8,
      },
    });
  } catch (error) {
    console.error('Get water log error:', error);
    res.status(500).json({ error: 'Failed to fetch water log' });
  }
}

/**
 * POST /api/water — Update water intake
 */
export async function updateWaterLog(req, res) {
  try {
    const date = req.body.date || new Date().toISOString().split('T')[0];
    const glasses = req.body.glasses;

    const log = await WaterModel.updateWaterLog(req.user.id, date, glasses);

    res.json({
      success: true,
      message: 'Water intake updated',
      water: {
        date,
        glasses: log.glasses,
        targetGlasses: log.target_glasses || 8,
      },
    });
  } catch (error) {
    console.error('Update water log error:', error);
    res.status(500).json({ error: 'Failed to update water intake' });
  }
}
