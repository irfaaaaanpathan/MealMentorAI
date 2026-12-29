import os
from playwright.sync_api import sync_playwright

html_content = """<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; font-family: 'Segoe UI', Arial, sans-serif; }
  body {
    width: 1200px;
    height: 800px;
    background: #ffffff;
    padding: 24px;
    display: flex;
    flex-direction: column;
    align-items: center;
  }
  .title-bar {
    text-align: center;
    margin-bottom: 20px;
  }
  .title-bar h2 {
    font-size: 22px;
    color: #0F172A;
    font-weight: 700;
  }
  .title-bar p {
    font-size: 13px;
    color: #64748B;
    margin-top: 4px;
  }
  .dfd-container {
    position: relative;
    width: 1140px;
    height: 700px;
    border: 1.5px solid #CBD5E1;
    border-radius: 12px;
    background: #F8FAFC;
    box-shadow: 0 4px 16px rgba(0,0,0,0.04);
  }

  /* SVG Canvas for arrows */
  svg.connector-canvas {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    pointer-events: none;
    z-index: 5;
  }

  /* Entities */
  .entity {
    position: absolute;
    width: 150px;
    height: 60px;
    background: #1E293B;
    color: #FFFFFF;
    border-radius: 8px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    font-size: 13px;
    font-weight: 600;
    box-shadow: 0 4px 10px rgba(0,0,0,0.15);
    z-index: 10;
    text-align: center;
    padding: 6px;
  }
  .entity-tag {
    font-size: 10px;
    color: #94A3B8;
    text-transform: uppercase;
    letter-spacing: 0.5px;
  }

  /* Processes */
  .process {
    position: absolute;
    width: 170px;
    height: 74px;
    background: #EFF6FF;
    border: 2px solid #2563EB;
    border-radius: 14px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    text-align: center;
    padding: 6px 10px;
    box-shadow: 0 3px 8px rgba(37,99,235,0.12);
    z-index: 10;
  }
  .process-id {
    font-size: 11px;
    font-weight: 700;
    color: #1D4ED8;
    background: #DBEAFE;
    padding: 2px 8px;
    border-radius: 6px;
    margin-bottom: 4px;
  }
  .process-name {
    font-size: 12px;
    font-weight: 600;
    color: #0F172A;
    line-height: 1.25;
  }

  /* Data Stores */
  .data-store {
    position: absolute;
    width: 180px;
    height: 52px;
    background: #FEF3C7;
    border-top: 2px solid #D97706;
    border-bottom: 2px solid #D97706;
    border-left: 5px solid #B45309;
    border-right: none;
    display: flex;
    flex-direction: column;
    justify-content: center;
    padding: 4px 12px;
    z-index: 10;
    box-shadow: 0 2px 6px rgba(217,119,6,0.15);
  }
  .ds-id {
    font-size: 10px;
    font-weight: 700;
    color: #B45309;
  }
  .ds-name {
    font-size: 11.5px;
    font-weight: 600;
    color: #78350F;
  }

  /* Flow Labels */
  .flow-label {
    position: absolute;
    background: #FFFFFF;
    padding: 2px 6px;
    border: 1px solid #E2E8F0;
    border-radius: 4px;
    font-size: 10.5px;
    font-weight: 500;
    color: #334155;
    z-index: 15;
    white-space: nowrap;
    box-shadow: 0 1px 3px rgba(0,0,0,0.06);
  }
</style>
</head>
<body>

<div class="title-bar">
  <h2>Data Flow Diagram (Level 2) - Food Vision &amp; Nutrition Engine</h2>
  <p>Decomposition of Process 2.0: Image Ingestion, AI Recognition, Nutrient Calculation &amp; Journaling</p>
</div>

<div class="dfd-container">
  <svg class="connector-canvas">
    <defs>
      <marker id="arrow" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
        <path d="M 0 1 L 10 5 L 0 9 z" fill="#2563EB" />
      </marker>
      <marker id="arrow-green" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
        <path d="M 0 1 L 10 5 L 0 9 z" fill="#059669" />
      </marker>
    </defs>

    <!-- Entity User to 2.1 -->
    <path d="M 170 85 L 260 85" fill="none" stroke="#2563EB" stroke-width="2" marker-end="url(#arrow)"/>

    <!-- 2.1 to 2.2 -->
    <path d="M 430 85 L 530 85" fill="none" stroke="#2563EB" stroke-width="2" marker-end="url(#arrow)"/>

    <!-- 2.2 to External Gemini -->
    <path d="M 700 85 L 810 85" fill="none" stroke="#2563EB" stroke-width="2" marker-end="url(#arrow)"/>
    <path d="M 810 115 L 700 115" fill="none" stroke="#2563EB" stroke-width="2" marker-end="url(#arrow)"/>

    <!-- 2.2 down to 2.3 -->
    <path d="M 615 125 L 615 210" fill="none" stroke="#2563EB" stroke-width="2" marker-end="url(#arrow)"/>

    <!-- D2 Nutrition Store to 2.3 -->
    <path d="M 370 245 L 530 245" fill="none" stroke="#059669" stroke-width="2" marker-end="url(#arrow-green)"/>

    <!-- 2.3 down to 2.4 -->
    <path d="M 615 285 L 615 370" fill="none" stroke="#2563EB" stroke-width="2" marker-end="url(#arrow)"/>

    <!-- D1 User Profile to 2.4 -->
    <path d="M 370 405 L 530 405" fill="none" stroke="#059669" stroke-width="2" marker-end="url(#arrow-green)"/>

    <!-- 2.4 down to 2.5 -->
    <path d="M 615 445 L 615 530" fill="none" stroke="#2563EB" stroke-width="2" marker-end="url(#arrow)"/>

    <!-- 2.5 to D3 Meal Journal -->
    <path d="M 530 565 L 370 565" fill="none" stroke="#059669" stroke-width="2" marker-end="url(#arrow-green)"/>

    <!-- 2.5 to User Output / Dashboard -->
    <path d="M 700 565 L 830 565" fill="none" stroke="#2563EB" stroke-width="2" marker-end="url(#arrow)"/>
  </svg>

  <!-- External Entities -->
  <div class="entity" style="left: 20px; top: 55px;">
    <span class="entity-tag">External Entity</span>
    <span>Mobile User / Camera</span>
  </div>

  <div class="entity" style="left: 810px; top: 70px; background: #3B82F6;">
    <span class="entity-tag" style="color:#DBEAFE;">Cloud Service</span>
    <span>Google Gemini Vision API</span>
  </div>

  <div class="entity" style="left: 830px; top: 535px; background: #0D9488;">
    <span class="entity-tag" style="color:#CCFBF1;">User Interface</span>
    <span>Daily Macro Dashboard</span>
  </div>

  <!-- Processes -->
  <div class="process" style="left: 260px; top: 48px;">
    <div class="process-id">Process 2.1</div>
    <div class="process-name">Image Ingestion &amp;<br>Base64 Compression</div>
  </div>

  <div class="process" style="left: 530px; top: 48px;">
    <div class="process-id">Process 2.2</div>
    <div class="process-name">Multimodal Inference &amp;<br>Visual Feature Extraction</div>
  </div>

  <div class="process" style="left: 530px; top: 210px;">
    <div class="process-id">Process 2.3</div>
    <div class="process-name">Food Classification &amp;<br>Portion Estimation</div>
  </div>

  <div class="process" style="left: 530px; top: 370px;">
    <div class="process-id">Process 2.4</div>
    <div class="process-name">Nutrient Analysis &amp;<br>Macro-Breakdown Engine</div>
  </div>

  <div class="process" style="left: 530px; top: 530px;">
    <div class="process-id">Process 2.5</div>
    <div class="process-name">Target Budget Validation<br>&amp; Journal Persistence</div>
  </div>

  <!-- Data Stores -->
  <div class="data-store" style="left: 190px; top: 220px;">
    <span class="ds-id">D2 [Store]</span>
    <span class="ds-name">IFCT Indian Food &amp; Nutrient Database</span>
  </div>

  <div class="data-store" style="left: 190px; top: 380px;">
    <span class="ds-id">D1 [Store]</span>
    <span class="ds-name">User Profile, BMR &amp; Clinical Goals</span>
  </div>

  <div class="data-store" style="left: 190px; top: 540px;">
    <span class="ds-id">D3 [Store]</span>
    <span class="ds-name">Firestore Meal Logs &amp; Health Journal</span>
  </div>

  <!-- Flow Labels -->
  <div class="flow-label" style="left: 175px; top: 65px;">Photo Stream</div>
  <div class="flow-label" style="left: 440px; top: 65px;">Optimized Image</div>
  <div class="flow-label" style="left: 710px; top: 65px;">Visual Prompt</div>
  <div class="flow-label" style="left: 710px; top: 120px;">Itemized Detection</div>
  <div class="flow-label" style="left: 625px; top: 155px;">Food Labels</div>
  <div class="flow-label" style="left: 395px; top: 225px;">Food Density / Grams</div>
  <div class="flow-label" style="left: 625px; top: 315px;">Portion Weights</div>
  <div class="flow-label" style="left: 390px; top: 385px;">Daily Calorie Limits</div>
  <div class="flow-label" style="left: 625px; top: 475px;">Calorie / Protein / Carbs</div>
  <div class="flow-label" style="left: 385px; top: 545px;">Logged Meal Record</div>
  <div class="flow-label" style="left: 715px; top: 545px;">Progress Update &amp; Alerts</div>

</div>

</body>
</html>
"""

with open('dfd_temp.html', 'w', encoding='utf-8') as f:
    f.write(html_content)

output_path = os.path.abspath('diagrams/fig_dfd_level2.png')

with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(viewport={'width': 1200, 'height': 800})
    page.goto(f'file:///{os.path.abspath("dfd_temp.html").replace(os.sep, "/")}')
    page.screenshot(path=output_path, full_page=True)
    browser.close()

if os.path.exists('dfd_temp.html'):
    os.remove('dfd_temp.html')

print(f"Successfully generated DFD Level 2 diagram at: {output_path}")
