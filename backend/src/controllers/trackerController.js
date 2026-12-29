import * as TrackerModel from '../models/trackerModel.js';

/**
 * GET /api/trackers?date=YYYY-MM-DD
 */
export async function getTrackers(req, res) {
  try {
    const date = req.query.date || new Date().toISOString().split('T')[0];
    const data = await TrackerModel.getDailyTrackers(req.user.id, date);
    res.json({ success: true, ...data });
  } catch (error) {
    console.error('Get trackers error:', error);
    res.status(500).json({ error: 'Failed to fetch trackers' });
  }
}

/**
 * PUT /api/trackers
 */
export async function saveTrackers(req, res) {
  try {
    const date = req.body.date || new Date().toISOString().split('T')[0];
    const { trackerData, trackerPrefs } = req.body;
    const saved = await TrackerModel.upsertDailyTrackers(req.user.id, date, {
      trackerData,
      trackerPrefs,
    });
    res.json({ success: true, ...saved });
  } catch (error) {
    console.error('Save trackers error:', error);
    res.status(500).json({ error: 'Failed to save trackers' });
  }
}
