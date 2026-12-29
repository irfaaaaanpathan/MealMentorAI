import puppeteer from 'puppeteer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const imgDir = path.resolve(__dirname, '..', 'diagrams');

if (!fs.existsSync(imgDir)) fs.mkdirSync(imgDir, { recursive: true });

async function generateGanttChart(browser) {
  const page = await browser.newPage();
  await page.setViewport({ width: 1400, height: 750, deviceScaleFactor: 2.5 });

  const phases = [
    { num: 'P1', name: 'Phase 1: Environment & Cloud Provisioning', start: 1, duration: 2, color: '#2563EB' },
    { num: 'P2', name: 'Phase 2: User Auth & Health Profiling', start: 3, duration: 2, color: '#059669' },
    { num: 'P3', name: 'Phase 3: Multimodal Food Vision Pipeline', start: 5, duration: 3, color: '#7C3AED' },
    { num: 'P4', name: 'Phase 4: Daily Meal Logging & Journaling', start: 8, duration: 2, color: '#D97706' },
    { num: 'P5', name: 'Phase 5: Interactive Analytics & Charts', start: 10, duration: 2, color: '#0D9488' },
    { num: 'P6', name: 'Phase 6: Context-Aware AI Dietitian', start: 12, duration: 3, color: '#DC2626' },
    { num: 'P7', name: 'Phase 7: Medical Lab Report OCR Parser', start: 15, duration: 2, color: '#CA8A04' },
    { num: 'P8', name: 'Phase 8: System Testing & Security Auditing', start: 17, duration: 2, color: '#475569' },
    { num: 'P9', name: 'Phase 9: Cloud Deployment & Final APK', start: 19, duration: 2, color: '#4338CA' }
  ];

  const html = `<!DOCTYPE html>
<html>
<head>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; font-family: 'Segoe UI', -apple-system, BlinkMacSystemFont, Arial, sans-serif; }
  body { padding: 25px; background: #ffffff; width: 1350px; }
  .title { text-align: center; font-size: 19px; font-weight: bold; color: #1E293B; margin-bottom: 20px; }

  .gantt-container {
    border: 1.5px solid #CBD5E1; border-radius: 8px; overflow: hidden; background: #fff;
    box-shadow: 0 4px 10px rgba(0,0,0,0.06);
  }
  .header-months {
    display: flex; background: #1E293B; color: #fff; font-weight: bold; font-size: 13px;
    border-bottom: 2px solid #0F172A;
  }
  .month-col { text-align: center; padding: 8px 0; border-right: 1px solid #334155; }
  .month-col:last-child { border-right: none; }

  .header-weeks {
    display: grid; grid-template-columns: 330px repeat(20, 1fr);
    background: #F1F5F9; font-size: 11px; font-weight: bold; color: #64748B; text-align: center;
    border-bottom: 1.5px solid #CBD5E1;
  }
  .week-cell { padding: 6px 0; border-right: 1px solid #CBD5E1; }
  .label-head { padding: 6px 14px; text-align: left; color: #1E293B; border-right: 2px solid #CBD5E1; font-size: 12px; }

  .row {
    display: grid; grid-template-columns: 330px repeat(20, 1fr);
    border-bottom: 1px solid #E2E8F0; height: 42px; align-items: center;
  }
  .row:nth-child(even) { background: #F8FAFC; }
  .row:last-child { border-bottom: none; }

  .phase-label {
    padding: 0 14px; font-size: 12.5px; font-weight: 600; color: #1E293B;
    border-right: 2px solid #CBD5E1; height: 100%; display: flex; align-items: center;
  }
  .grid-cell { height: 100%; border-right: 1px solid #F1F5F9; position: relative; }

  .gantt-bar {
    position: absolute; top: 7px; height: 26px; border-radius: 5px;
    display: flex; align-items: center; justify-content: center; color: #fff;
    font-size: 11px; font-weight: bold; box-shadow: 0 2px 4px rgba(0,0,0,0.12);
  }
</style>
</head>
<body>
  <div class="title">Figure 3.1: Gantt Chart for MealMentor AI Project (20 Weeks / 9 Phases)</div>
  <div class="gantt-container">
    <div class="header-months">
      <div style="width: 330px; text-align: left; padding-left: 14px; border-right: 2px solid #0F172A;">Project Phases</div>
      <div class="month-col" style="flex: 4;">Month 1 (Requirements & Setup)</div>
      <div class="month-col" style="flex: 4;">Month 2 (Core Development)</div>
      <div class="month-col" style="flex: 4;">Month 3 (AI Pipelines)</div>
      <div class="month-col" style="flex: 4;">Month 4 (Dietitian & Reports)</div>
      <div class="month-col" style="flex: 4;">Month 5 (Testing & Deploy)</div>
    </div>
    <div class="header-weeks">
      <div class="label-head">Activities / Deliverables</div>
      ${Array.from({length: 20}, (_, i) => `<div class="week-cell">W${i+1}</div>`).join('')}
    </div>
    ${phases.map(p => {
      const leftPercent = ((p.start - 1) / 20) * 100;
      const widthPercent = (p.duration / 20) * 100;
      return `
        <div class="row">
          <div class="phase-label">${p.name}</div>
          <div style="grid-column: span 20; position: relative; height: 100%; display: grid; grid-template-columns: repeat(20, 1fr);">
            ${Array.from({length: 20}, () => `<div class="grid-cell"></div>`).join('')}
            <div class="gantt-bar" style="left: calc(${leftPercent}% + 3px); width: calc(${widthPercent}% - 6px); background-color: ${p.color};">
              ${p.duration} Wk${p.duration > 1 ? 's' : ''} (${p.num})
            </div>
          </div>
        </div>
      `;
    }).join('')}
  </div>
</body>
</html>`;

  await page.setContent(html, { waitUntil: 'networkidle0' });
  const container = await page.$('body');
  const imgPath = path.join(imgDir, 'fig_3_1_gantt_chart.png');
  await container.screenshot({ path: imgPath, type: 'png', omitBackground: false });
  console.log(`Saved Fig 3.1: ${imgPath}`);
  await page.close();
}

async function generateAgileModel(browser) {
  const page = await browser.newPage();
  await page.setViewport({ width: 1100, height: 500, deviceScaleFactor: 2.5 });

  const html = `<!DOCTYPE html>
<html>
<head>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; font-family: 'Segoe UI', Arial, sans-serif; }
  body { padding: 25px; background: #ffffff; width: 1050px; }
  .title { text-align: center; font-size: 18px; font-weight: bold; color: #1E293B; margin-bottom: 25px; }
  
  .diagram-container {
    display: flex; align-items: center; justify-content: space-between;
    background: #F8FAFC; border: 1.5px solid #E2E8F0; border-radius: 10px;
    padding: 25px 20px; box-shadow: 0 4px 10px rgba(0,0,0,0.04);
  }
  .stage-card {
    background: #ffffff; border: 1.5px solid #CBD5E1; border-radius: 8px;
    padding: 16px 12px; width: 165px; text-align: center;
    box-shadow: 0 2px 5px rgba(0,0,0,0.05);
  }
  .stage-badge {
    display: inline-block; font-size: 10px; font-weight: bold; color: #fff;
    padding: 3px 8px; border-radius: 12px; margin-bottom: 8px; text-transform: uppercase;
  }
  .stage-title { font-size: 13px; font-weight: bold; color: #1E293B; margin-bottom: 6px; }
  .stage-desc { font-size: 10.5px; color: #64748B; line-height: 1.35; }
  
  .arrow {
    display: flex; flex-direction: column; align-items: center; justify-content: center;
    color: #94A3B8; font-size: 20px; font-weight: bold;
  }
  .arrow span { font-size: 9.5px; color: #64748B; font-weight: 600; margin-top: 2px; }

  .sprint-loop {
    border: 2px dashed #3B82F6; background: #EFF6FF; border-radius: 12px;
    padding: 16px 14px; width: 230px; text-align: center; position: relative;
  }
  .loop-badge {
    position: absolute; top: -11px; left: 50%; transform: translateX(-50%);
    background: #2563EB; color: #fff; font-size: 10px; font-weight: bold;
    padding: 2px 10px; border-radius: 10px;
  }
  .sprint-steps {
    display: flex; flex-direction: column; gap: 6px; margin-top: 6px;
  }
  .sprint-step {
    background: #ffffff; border: 1px solid #BFDBFE; border-radius: 6px;
    padding: 5px; font-size: 11px; font-weight: 600; color: #1D4ED8;
  }
</style>
</head>
<body>
  <div class="title">Figure 3.2: Agile Scrum Development Lifecycle for MealMentor AI</div>
  <div class="diagram-container">
    <div class="stage-card">
      <div class="stage-badge" style="background: #64748B;">Input</div>
      <div class="stage-title">Product Backlog</div>
      <div class="stage-desc">Prioritized epics: Vision OCR, Chatbot, Calorie Tracking, Bloodwork Parser</div>
    </div>

    <div class="arrow">➔<span>Sprint Prep</span></div>

    <div class="stage-card">
      <div class="stage-badge" style="background: #0284C7;">Planning</div>
      <div class="stage-title">Sprint Planning</div>
      <div class="stage-desc">2-Week Sprint target selection, schema design, task estimation</div>
    </div>

    <div class="arrow">➔<span>Iteration</span></div>

    <div class="sprint-loop">
      <div class="loop-badge">2-WEEK SPRINT CYCLE</div>
      <div class="sprint-steps">
        <div class="sprint-step">1. UI & Screen Implementation</div>
        <div class="sprint-step">2. REST API & DB Migration</div>
        <div class="sprint-step">3. AI Vision / Prompt Tuning</div>
        <div class="sprint-step">4. Daily Standups & Unit Tests</div>
      </div>
    </div>

    <div class="arrow">➔<span>Review</span></div>

    <div class="stage-card">
      <div class="stage-badge" style="background: #E11D48;">Evaluation</div>
      <div class="stage-title">Sprint Review</div>
      <div class="stage-desc">Accuracy audit on Indian dishes, prompt refinement, demo</div>
    </div>

    <div class="arrow">➔<span>Output</span></div>

    <div class="stage-card" style="border-color: #10B981; background: #F0FDF4;">
      <div class="stage-badge" style="background: #059669;">Release</div>
      <div class="stage-title">Working Increment</div>
      <div class="stage-desc">Verified Android APK builds, documented APIs, stable features</div>
    </div>
  </div>
</body>
</html>`;

  await page.setContent(html, { waitUntil: 'networkidle0' });
  const container = await page.$('body');
  const imgPath = path.join(imgDir, 'fig_3_2_agile_model.png');
  await container.screenshot({ path: imgPath, type: 'png', omitBackground: false });
  console.log(`Saved Fig 3.2: ${imgPath}`);
  await page.close();
}

async function generateUseCaseDiagram(browser) {
  const page = await browser.newPage();
  await page.setViewport({ width: 1100, height: 700, deviceScaleFactor: 2.5 });

  const html = `<!DOCTYPE html>
<html>
<head>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; font-family: 'Segoe UI', Arial, sans-serif; }
  body { padding: 25px; background: #ffffff; width: 1050px; }
  .title { text-align: center; font-size: 18px; font-weight: bold; color: #1E293B; margin-bottom: 20px; }

  .diagram-frame {
    display: flex; justify-content: space-between; align-items: center;
    border: 2px solid #CBD5E1; border-radius: 12px; padding: 25px 30px;
    background: #FAFAFA;
  }
  .actor-column {
    display: flex; flex-direction: column; align-items: center; justify-content: center; width: 140px;
  }
  .actor-icon {
    width: 60px; height: 60px; border-radius: 50%; background: #EFF6FF; border: 2.5px solid #2563EB;
    display: flex; align-items: center; justify-content: center; font-size: 26px; margin-bottom: 8px;
  }
  .actor-name { font-size: 13px; font-weight: bold; color: #1E293B; text-align: center; }
  .actor-role { font-size: 10.5px; color: #64748B; text-align: center; }

  .system-boundary {
    flex: 1; margin: 0 35px; border: 2px solid #3B82F6; border-radius: 10px;
    background: #FFFFFF; padding: 18px 20px; position: relative;
    box-shadow: 0 4px 12px rgba(59,130,246,0.06);
  }
  .boundary-title {
    position: absolute; top: -12px; left: 24px; background: #2563EB; color: #fff;
    font-size: 11px; font-weight: bold; padding: 2px 14px; border-radius: 6px; letter-spacing: 0.5px;
  }
  .use-cases-grid {
    display: grid; grid-template-columns: 1fr 1fr; gap: 12px 16px; margin-top: 10px;
  }
  .use-case-oval {
    border: 1.5px solid #0284C7; background: #F0F9FF; border-radius: 24px;
    padding: 10px 14px; font-size: 11.5px; font-weight: 600; color: #0369A1;
    text-align: center; display: flex; align-items: center; justify-content: center;
    box-shadow: 0 1px 3px rgba(0,0,0,0.04);
  }
</style>
</head>
<body>
  <div class="title">Figure 4.1: UML Use Case Diagram for MealMentor AI System</div>
  <div class="diagram-frame">
    <div class="actor-column">
      <div class="actor-icon">👤</div>
      <div class="actor-name">Registered User</div>
      <div class="actor-role">(Mobile Patient / Client)</div>
    </div>

    <div class="system-boundary">
      <div class="boundary-title">MealMentor AI System Boundary</div>
      <div class="use-cases-grid">
        <div class="use-case-oval">UC1: Register & Authenticate (JWT)</div>
        <div class="use-case-oval">UC2: Configure Health Goals & Conditions</div>
        <div class="use-case-oval">UC3: Capture / Upload Food Photograph</div>
        <div class="use-case-oval">UC4: Visual Food Recognition & Segmentation</div>
        <div class="use-case-oval">UC5: Automated Calorie & Macro Estimation</div>
        <div class="use-case-oval">UC6: Log Meal to Daily Calorie Budget</div>
        <div class="use-case-oval">UC7: Upload & Parse Medical Lab PDF</div>
        <div class="use-case-oval">UC8: Extract Biomarkers via Clinical OCR</div>
        <div class="use-case-oval">UC9: Consult Context-Aware AI Dietitian</div>
        <div class="use-case-oval">UC10: View Historical Nutritional Charts</div>
      </div>
    </div>

    <div class="actor-column">
      <div class="actor-icon" style="border-color: #7C3AED; background: #F5F3FF;">🤖</div>
      <div class="actor-name">Cloud AI Engine</div>
      <div class="actor-role">(GPT-4o Vision & Gemini)</div>
    </div>
  </div>
</body>
</html>`;

  await page.setContent(html, { waitUntil: 'networkidle0' });
  const container = await page.$('body');
  const imgPath = path.join(imgDir, 'fig_4_1_use_case_diagram.png');
  await container.screenshot({ path: imgPath, type: 'png', omitBackground: false });
  console.log(`Saved Fig 4.1: ${imgPath}`);
  await page.close();
}

async function generateActivityDiagram(browser) {
  const page = await browser.newPage();
  await page.setViewport({ width: 900, height: 1100, deviceScaleFactor: 2.5 });

  const html = `<!DOCTYPE html>
<html>
<head>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; font-family: 'Segoe UI', Arial, sans-serif; }
  body { padding: 25px; background: #ffffff; width: 850px; }
  .title { text-align: center; font-size: 18px; font-weight: bold; color: #1E293B; margin-bottom: 20px; }

  .flow-container {
    display: flex; flex-direction: column; align-items: center; gap: 0;
    max-width: 620px; margin: 0 auto;
  }
  .circle-node {
    width: 28px; height: 28px; border-radius: 50%; background: #1E293B;
  }
  .circle-end {
    width: 32px; height: 32px; border-radius: 50%; border: 3px solid #1E293B;
    display: flex; align-items: center; justify-content: center;
  }
  .circle-end-inner { width: 18px; height: 18px; border-radius: 50%; background: #1E293B; }

  .action-box {
    background: #FFFFFF; border: 1.5px solid #3B82F6; border-radius: 8px;
    padding: 10px 18px; font-size: 12px; font-weight: 600; color: #1E293B;
    text-align: center; width: 380px; box-shadow: 0 2px 5px rgba(0,0,0,0.04);
  }
  .action-box.highlight {
    background: #EFF6FF; border-color: #2563EB; color: #1D4ED8;
  }
  .action-box.decision {
    background: #FEF3C7; border-color: #D97706; color: #92400E; border-radius: 6px;
    transform: rotate(0deg); width: 320px;
  }

  .arrow-down {
    height: 24px; width: 2px; background: #94A3B8; position: relative; margin: 2px 0;
  }
  .arrow-down::after {
    content: ''; position: absolute; bottom: 0; left: -4px;
    border-left: 5px solid transparent; border-right: 5px solid transparent;
    border-top: 6px solid #94A3B8;
  }
  .tag { font-size: 9.5px; color: #64748B; font-weight: bold; background: #fff; padding: 0 4px; }
</style>
</head>
<body>
  <div class="title">Figure 4.2: Activity Diagram for AI Food Logging & Nutritional Analysis</div>
  <div class="flow-container">
    <div class="circle-node" title="Start"></div>
    <div class="arrow-down"></div>

    <div class="action-box">Launch MealMentor AI & Authenticate (JWT)</div>
    <div class="arrow-down"></div>

    <div class="action-box">Open Camera View & Capture Food Photograph</div>
    <div class="arrow-down"></div>

    <div class="action-box highlight">Transmit Image to Backend (POST /api/meals Multipart)</div>
    <div class="arrow-down"></div>

    <div class="action-box highlight">Store Raw Image in Blob Storage & Invoke Multimodal Vision API</div>
    <div class="arrow-down"></div>

    <div class="action-box">Parse AI Response: Detected Items, Portions (g) & Macronutrients</div>
    <div class="arrow-down"></div>

    <div class="action-box decision">User Validates or Edits Portion Estimates?</div>
    <div class="arrow-down"></div>

    <div class="action-box">Confirm Meal & Persist to PostgreSQL (meals + nutrition_entries)</div>
    <div class="arrow-down"></div>

    <div class="action-box highlight">Trigger Aggregate Calculation: Update daily_summaries Table</div>
    <div class="arrow-down"></div>

    <div class="action-box">Re-render Dashboard Calorie Rings & Trend Graphs</div>
    <div class="arrow-down"></div>

    <div class="action-box">Optionally Query AI Dietitian with Live Nutritional Deficit</div>
    <div class="arrow-down"></div>

    <div class="circle-end">
      <div class="circle-end-inner"></div>
    </div>
  </div>
</body>
</html>`;

  await page.setContent(html, { waitUntil: 'networkidle0' });
  const container = await page.$('body');
  const imgPath = path.join(imgDir, 'fig_4_2_activity_diagram.png');
  await container.screenshot({ path: imgPath, type: 'png', omitBackground: false });
  console.log(`Saved Fig 4.2: ${imgPath}`);
  await page.close();
}

async function generateSequenceDiagram(browser) {
  const page = await browser.newPage();
  await page.setViewport({ width: 1200, height: 750, deviceScaleFactor: 2.5 });

  const html = `<!DOCTYPE html>
<html>
<head>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; font-family: 'Segoe UI', Arial, sans-serif; }
  body { padding: 25px; background: #ffffff; width: 1150px; }
  .title { text-align: center; font-size: 18px; font-weight: bold; color: #1E293B; margin-bottom: 25px; }

  .seq-container {
    display: grid; grid-template-columns: repeat(5, 1fr); position: relative;
    border: 1.5px solid #CBD5E1; border-radius: 10px; padding: 20px 15px 30px 15px;
    background: #FAFAFA;
  }
  .actor-header {
    background: #1E293B; color: #fff; border-radius: 6px; padding: 10px 8px;
    text-align: center; font-size: 12px; font-weight: bold; z-index: 2; margin: 0 auto; width: 160px;
  }
  .lifeline {
    position: absolute; top: 60px; bottom: 20px; width: 2px;
    border-left: 2px dashed #94A3B8; z-index: 1;
  }

  .messages-layer {
    position: absolute; top: 80px; left: 0; right: 0; bottom: 30px; z-index: 3;
    display: flex; flex-direction: column; gap: 24px; padding: 0 40px;
  }
  .msg-row { position: relative; width: 100%; height: 26px; }
  .msg-line {
    position: absolute; top: 12px; height: 2px; background: #2563EB;
  }
  .msg-line.dashed { background: none; border-top: 2px dashed #059669; }
  .msg-text {
    position: absolute; top: -14px; font-size: 11px; font-weight: 600; color: #1E293B;
    background: #FAFAFA; padding: 0 6px; white-space: nowrap;
  }
  .msg-arrow-right {
    position: absolute; right: -2px; top: -4px; border-top: 5px solid transparent;
    border-bottom: 5px solid transparent; border-left: 6px solid #2563EB;
  }
  .msg-arrow-left {
    position: absolute; left: -2px; top: -4px; border-top: 5px solid transparent;
    border-bottom: 5px solid transparent; border-right: 6px solid #059669;
  }
</style>
</head>
<body>
  <div class="title">Figure 4.3: Sequence Diagram of Food Logging & AI Nutritional Analysis</div>
  <div class="seq-container">
    <div style="display:flex; justify-content:center;"><div class="actor-header">👤 User (App)</div></div>
    <div style="display:flex; justify-content:center;"><div class="actor-header" style="background:#2563EB;">📱 React Native Client</div></div>
    <div style="display:flex; justify-content:center;"><div class="actor-header" style="background:#475569;">⚙️ Node.js Express API</div></div>
    <div style="display:flex; justify-content:center;"><div class="actor-header" style="background:#7C3AED;">🤖 Azure OpenAI / Gemini</div></div>
    <div style="display:flex; justify-content:center;"><div class="actor-header" style="background:#059669;">🗄️ PostgreSQL + Vector</div></div>

    <!-- Lifelines -->
    <div class="lifeline" style="left: 10%;"></div>
    <div class="lifeline" style="left: 30%;"></div>
    <div class="lifeline" style="left: 50%;"></div>
    <div class="lifeline" style="left: 70%;"></div>
    <div class="lifeline" style="left: 90%;"></div>

    <div class="messages-layer">
      <!-- 1: User to App -->
      <div class="msg-row">
        <div class="msg-line" style="left: 10%; width: 20%;">
          <div class="msg-arrow-right"></div>
          <span class="msg-text" style="left: 15%;">1. Snaps food photo & taps Analyze</span>
        </div>
      </div>

      <!-- 2: App to Express -->
      <div class="msg-row">
        <div class="msg-line" style="left: 30%; width: 20%;">
          <div class="msg-arrow-right"></div>
          <span class="msg-text" style="left: 10%;">2. POST /api/meals (multipart/form-data)</span>
        </div>
      </div>

      <!-- 3: Express to AI -->
      <div class="msg-row">
        <div class="msg-line" style="left: 50%; width: 20%;">
          <div class="msg-arrow-right"></div>
          <span class="msg-text" style="left: 10%;">3. Prompt Vision API (Image Buffer + Schema)</span>
        </div>
      </div>

      <!-- 4: AI to Express -->
      <div class="msg-row">
        <div class="msg-line dashed" style="left: 50%; width: 20%;">
          <div class="msg-arrow-left"></div>
          <span class="msg-text" style="left: 8%; color:#059669;">4. Return Structured Nutrition JSON</span>
        </div>
      </div>

      <!-- 5: Express to PostgreSQL -->
      <div class="msg-row">
        <div class="msg-line" style="left: 50%; width: 40%;">
          <div class="msg-arrow-right"></div>
          <span class="msg-text" style="left: 20%;">5. INSERT meal, nutrition_entries, upsert daily_summaries</span>
        </div>
      </div>

      <!-- 6: PostgreSQL to Express -->
      <div class="msg-row">
        <div class="msg-line dashed" style="left: 50%; width: 40%;">
          <div class="msg-arrow-left"></div>
          <span class="msg-text" style="left: 30%; color:#059669;">6. Confirm Transaction Commit (OK)</span>
        </div>
      </div>

      <!-- 7: Express to Client -->
      <div class="msg-row">
        <div class="msg-line dashed" style="left: 30%; width: 20%;">
          <div class="msg-arrow-left"></div>
          <span class="msg-text" style="left: 12%; color:#059669;">7. 200 OK (Meal Analysis & New Macros)</span>
        </div>
      </div>

      <!-- 8: Client to User -->
      <div class="msg-row">
        <div class="msg-line dashed" style="left: 10%; width: 20%;">
          <div class="msg-arrow-left"></div>
          <span class="msg-text" style="left: 10%; color:#059669;">8. Render Updated Dashboard & Progress Rings</span>
        </div>
      </div>
    </div>
  </div>
</body>
</html>`;

  await page.setContent(html, { waitUntil: 'networkidle0' });
  const container = await page.$('body');
  const imgPath = path.join(imgDir, 'fig_4_3_sequence_diagram.png');
  await container.screenshot({ path: imgPath, type: 'png', omitBackground: false });
  console.log(`Saved Fig 4.3: ${imgPath}`);
  await page.close();
}

async function generateErdDiagram(browser) {
  const page = await browser.newPage();
  await page.setViewport({ width: 1200, height: 780, deviceScaleFactor: 2.5 });

  const html = `<!DOCTYPE html>
<html>
<head>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; font-family: 'Segoe UI', Arial, sans-serif; }
  body { padding: 25px; background: #ffffff; width: 1150px; }
  .title { text-align: center; font-size: 18px; font-weight: bold; color: #1E293B; margin-bottom: 25px; }

  .erd-layout {
    display: grid; grid-template-columns: 280px 100px 320px 100px 280px;
    align-items: center; justify-content: center; gap: 0;
  }
  .entity-card {
    background: #fff; border: 1.5px solid #CBD5E1; border-radius: 8px; overflow: hidden;
    box-shadow: 0 3px 8px rgba(0,0,0,0.06);
  }
  .entity-header {
    background: #1E293B; color: #fff; padding: 8px 12px; font-size: 13px; font-weight: bold;
    display: flex; justify-content: space-between; align-items: center;
  }
  .entity-header.blue { background: #2563EB; }
  .entity-header.teal { background: #0D9488; }
  .entity-header.amber { background: #D97706; }
  .entity-header.rose { background: #E11D48; }

  .entity-fields { padding: 8px 12px; font-size: 11px; line-height: 1.6; }
  .pk { font-weight: bold; color: #DC2626; }
  .fk { font-weight: bold; color: #2563EB; }
  .field-type { color: #64748B; font-size: 10px; margin-left: 4px; }

  .conn-col {
    display: flex; flex-direction: column; align-items: center; justify-content: center; position: relative;
  }
  .conn-line {
    width: 100%; height: 2px; background: #64748B; position: relative;
  }
  .cardinality {
    position: absolute; top: -16px; font-size: 10.5px; font-weight: bold; color: #1E293B;
    background: #fff; padding: 0 4px; border: 1px solid #CBD5E1; border-radius: 4px;
  }

  .grid-vertical {
    display: flex; flex-direction: column; gap: 20px;
  }
</style>
</head>
<body>
  <div class="title">Figure 4.4: Entity Relationship Diagram (PostgreSQL + pgvector Schema)</div>
  <div class="erd-layout">
    <!-- Left Column: USERS -->
    <div class="entity-card">
      <div class="entity-header">
        <span>USERS</span><span>1</span>
      </div>
      <div class="entity-fields">
        <div><span class="pk">PK</span> id <span class="field-type">UUID</span></div>
        <div>email <span class="field-type">VARCHAR(255)</span></div>
        <div>password_hash <span class="field-type">VARCHAR(255)</span></div>
        <div>age <span class="field-type">INT</span></div>
        <div>height, weight <span class="field-type">NUMERIC</span></div>
        <div>goals <span class="field-type">VARCHAR(50)</span></div>
        <div>dietary_preferences <span class="field-type">TEXT[]</span></div>
        <div>allergies <span class="field-type">TEXT[]</span></div>
        <div>health_conditions <span class="field-type">TEXT[]</span></div>
        <div>profile_embedding <span class="field-type">vector(1536)</span></div>
        <div>created_at <span class="field-type">TIMESTAMP</span></div>
      </div>
    </div>

    <!-- Connector 1 -->
    <div class="conn-col">
      <div class="conn-line"></div>
      <div class="cardinality">1 : N</div>
    </div>

    <!-- Center Column: MEALS and DAILY_SUMMARIES -->
    <div class="grid-vertical">
      <div class="entity-card">
        <div class="entity-header blue">
          <span>MEALS</span><span>N</span>
        </div>
        <div class="entity-fields">
          <div><span class="pk">PK</span> id <span class="field-type">UUID</span></div>
          <div><span class="fk">FK</span> user_id <span class="field-type">UUID</span></div>
          <div>meal_type <span class="field-type">VARCHAR(50)</span></div>
          <div>name <span class="field-type">VARCHAR(255)</span></div>
          <div>image_url <span class="field-type">TEXT</span></div>
          <div>logged_at <span class="field-type">TIMESTAMP</span></div>
        </div>
      </div>

      <div class="entity-card">
        <div class="entity-header teal">
          <span>DAILY_SUMMARIES</span><span>N</span>
        </div>
        <div class="entity-fields">
          <div><span class="pk">PK</span> id <span class="field-type">UUID</span></div>
          <div><span class="fk">FK</span> user_id <span class="field-type">UUID</span></div>
          <div>date <span class="field-type">DATE (UNIQUE)</span></div>
          <div>total_calories <span class="field-type">INT</span></div>
          <div>total_protein, carbs, fat <span class="field-type">NUMERIC</span></div>
        </div>
      </div>
    </div>

    <!-- Connector 2 -->
    <div class="conn-col">
      <div class="conn-line"></div>
      <div class="cardinality">1 : N</div>
    </div>

    <!-- Right Column: NUTRITION_ENTRIES, HEALTH_REPORTS, CHAT_MESSAGES -->
    <div class="grid-vertical">
      <div class="entity-card">
        <div class="entity-header amber">
          <span>NUTRITION_ENTRIES</span><span>N</span>
        </div>
        <div class="entity-fields">
          <div><span class="pk">PK</span> id <span class="field-type">UUID</span></div>
          <div><span class="fk">FK</span> meal_id <span class="field-type">UUID</span></div>
          <div>food_name <span class="field-type">VARCHAR(255)</span></div>
          <div>calories <span class="field-type">INT</span></div>
          <div>protein, carbs, fat <span class="field-type">NUMERIC</span></div>
          <div>vitamins, minerals <span class="field-type">JSONB</span></div>
        </div>
      </div>

      <div class="entity-card">
        <div class="entity-header rose">
          <span>HEALTH_REPORTS</span><span>N</span>
        </div>
        <div class="entity-fields">
          <div><span class="pk">PK</span> id <span class="field-type">UUID</span></div>
          <div><span class="fk">FK</span> user_id <span class="field-type">UUID</span></div>
          <div>file_url <span class="field-type">TEXT</span></div>
          <div>parsed_data <span class="field-type">JSONB</span></div>
        </div>
      </div>
    </div>
  </div>
</body>
</html>`;

  await page.setContent(html, { waitUntil: 'networkidle0' });
  const container = await page.$('body');
  const imgPath = path.join(imgDir, 'fig_4_4_erd_diagram.png');
  await container.screenshot({ path: imgPath, type: 'png', omitBackground: false });
  console.log(`Saved Fig 4.4: ${imgPath}`);
  await page.close();
}

async function main() {
  console.log('🚀 Generating all report diagrams via Puppeteer...');
  const browser = await puppeteer.launch({
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  await generateGanttChart(browser);
  await generateAgileModel(browser);
  await generateUseCaseDiagram(browser);
  await generateActivityDiagram(browser);
  await generateSequenceDiagram(browser);
  await generateErdDiagram(browser);

  await browser.close();
  console.log('🎉 All 6 diagrams generated successfully in diagrams/ folder!');
}

main().catch(err => {
  console.error('Error generating diagrams:', err);
  process.exit(1);
});
