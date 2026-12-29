import * as ReportModel from '../models/reportModel.js';
import { uploadToBlob } from '../config/blob-storage.js';
import { analyzeLabReport } from '../services/geminiService.js';

/**
 * POST /api/reports/upload — Upload and analyze a health report
 * Expects multipart/form-data with file field 'report'
 */
export async function uploadReport(req, res) {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded. Please upload a PDF or image.' });
    }

    const file = req.file;
    const reportName = req.body.reportName || file.originalname || 'Health Report';

    // Upload to Azure Blob Storage
    let fileUrl;
    try {
      fileUrl = await uploadToBlob(file.buffer, file.originalname, 'reports');
    } catch (blobError) {
      console.error('Blob upload error:', blobError);
      return res.status(502).json({ error: 'Failed to upload file to storage' });
    }

    // Create report record
    const report = await ReportModel.createReport(req.user?.id || null, {
      reportName,
      fileUrl,
      fileSizeBytes: file.size,
    });

    // Analyze in background (don't block response)
    analyzeReportAsync(report.id, req.body.reportText || '', req.user?.id || null);

    res.status(201).json({
      success: true,
      message: 'Report uploaded and queued for analysis',
      report: {
        id: report.id,
        reportName: report.report_name,
        fileUrl: report.file_url,
        status: report.status,
        uploadedAt: report.uploaded_at,
      },
    });
  } catch (error) {
    console.error('Upload report error:', error);
    res.status(500).json({ error: 'Failed to upload report' });
  }
}

/**
 * POST /api/reports/analyze — Analyze report text directly (no file upload)
 */
export async function analyzeReportText(req, res) {
  try {
    const { reportText, userContext } = req.body;

    if (!reportText || !reportText.trim()) {
      return res.status(400).json({ error: 'Report text is required' });
    }

    const result = await analyzeLabReport(reportText.trim(), userContext || null);

    if (result.success) {
      res.json({ success: true, data: result.data });
    } else {
      res.status(502).json({ success: false, error: result.error });
    }
  } catch (error) {
    console.error('Analyze report error:', error);
    res.status(500).json({ error: 'Failed to analyze report' });
  }
}

/**
 * GET /api/reports — Get all reports for the user
 */
export async function getReports(req, res) {
  try {
    const reports = await ReportModel.getReportsByUser(req.user.id);

    res.json({
      success: true,
      reports: reports.map(formatReport),
    });
  } catch (error) {
    console.error('Get reports error:', error);
    res.status(500).json({ error: 'Failed to fetch reports' });
  }
}

/**
 * GET /api/reports/:id — Get a single report with analysis data
 */
export async function getReport(req, res) {
  try {
    const report = await ReportModel.getReportById(req.params.id, req.user.id);
    if (!report) {
      return res.status(404).json({ error: 'Report not found' });
    }

    res.json({
      success: true,
      report: formatReport(report),
    });
  } catch (error) {
    console.error('Get report error:', error);
    res.status(500).json({ error: 'Failed to fetch report' });
  }
}

/**
 * DELETE /api/reports/:id — Delete a report
 */
export async function deleteReportHandler(req, res) {
  try {
    const deleted = await ReportModel.deleteReport(req.params.id, req.user.id);
    if (!deleted) {
      return res.status(404).json({ error: 'Report not found' });
    }

    res.json({ success: true, message: 'Report deleted successfully' });
  } catch (error) {
    console.error('Delete report error:', error);
    res.status(500).json({ error: 'Failed to delete report' });
  }
}

/**
 * GET /api/reports/markers/latest — Get latest health markers
 */
export async function getLatestMarkers(req, res) {
  try {
    const markers = await ReportModel.getLatestMarkers(req.user.id);
    res.json({ success: true, markers: markers || {} });
  } catch (error) {
    console.error('Get markers error:', error);
    res.status(500).json({ error: 'Failed to fetch health markers' });
  }
}

/**
 * Async background analysis of a report.
 */
async function analyzeReportAsync(reportId, reportText, userId) {
  try {
    if (!reportText) {
      // If no text was provided, we can't analyze it yet — mark as pending
      return;
    }

    const result = await analyzeLabReport(reportText);
    if (result.success) {
      await ReportModel.updateReportAnalysis(reportId, {
        parsedData: result.data.markers || result.data,
        summary: result.data.summary || '',
        dietaryRecommendations: result.data.dietaryRecommendations || [],
      });
    } else {
      await ReportModel.markReportFailed(reportId);
    }
  } catch (error) {
    console.error('Background report analysis error:', error);
    await ReportModel.markReportFailed(reportId);
  }
}

function formatReport(report) {
  return {
    id: report.id,
    reportName: report.report_name,
    fileUrl: report.file_url,
    fileSizeBytes: report.file_size_bytes,
    status: report.status,
    parsedData: report.parsed_data,
    summary: report.summary,
    dietaryRecommendations: report.dietary_recommendations,
    uploadedAt: report.uploaded_at,
  };
}
