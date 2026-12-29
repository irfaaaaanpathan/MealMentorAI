import os
from playwright.sync_api import sync_playwright

output_dir = os.path.abspath('diagrams')
os.makedirs(output_dir, exist_ok=True)

# ==============================================================================
# 1. USE CASE DIAGRAM (UML compliant, stick figures, association lines, include tags)
# ==============================================================================
use_case_html = """<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; font-family: 'Segoe UI', Arial, sans-serif; }
  body { padding: 30px; background: #ffffff; width: 1200px; height: 860px; position: relative; }
  .title { text-align: center; font-size: 20px; font-weight: bold; color: #0F172A; margin-bottom: 25px; }

  .diagram-wrapper {
    position: relative; width: 1140px; height: 760px;
    border: 1.5px solid #CBD5E1; border-radius: 12px; background: #FAFAFA;
  }

  /* SYSTEM BOUNDARY */
  .system-boundary {
    position: absolute; left: 240px; top: 30px; width: 660px; height: 700px;
    border: 2px solid #2563EB; border-radius: 10px; background: #FFFFFF;
    box-shadow: 0 4px 14px rgba(37,99,235,0.08);
  }
  .boundary-badge {
    position: absolute; top: -14px; left: 30px; background: #2563EB; color: #FFFFFF;
    font-size: 12px; font-weight: bold; padding: 3px 16px; border-radius: 6px; letter-spacing: 0.5px;
  }

  /* ACTORS */
  .actor-block {
    position: absolute; width: 180px; text-align: center;
  }
  .actor-left { left: 30px; top: 250px; }
  .actor-right { right: 30px; top: 250px; }

  .stick-figure {
    margin: 0 auto 10px auto; width: 60px; height: 95px;
  }
  .actor-title {
    font-size: 15px; font-weight: bold; color: #0F172A; line-height: 1.3;
  }
  .actor-subtitle {
    font-size: 11.5px; color: #64748B; margin-top: 3px;
  }

  /* USE CASE OVALS */
  .use-case {
    position: absolute; width: 270px; height: 48px; border-radius: 28px;
    background: #F0F9FF; border: 1.8px solid #0284C7;
    display: flex; align-items: center; justify-content: center;
    font-size: 11.5px; font-weight: 600; color: #0369A1; text-align: center;
    padding: 0 12px; box-shadow: 0 2px 4px rgba(2,132,199,0.08);
    z-index: 10;
  }
  .use-case.ai {
    background: #FAF5FF; border-color: #9333EA; color: #7E22CE;
    box-shadow: 0 2px 4px rgba(147,51,234,0.08);
  }

  /* SVG OVERLAY FOR ASSOCIATION & INCLUDE LINES */
  svg.connections {
    position: absolute; top: 0; left: 0; width: 1140px; height: 760px;
    pointer-events: none; z-index: 5;
  }
  .assoc-line { stroke: #334155; stroke-width: 1.6; }
  .ai-assoc-line { stroke: #9333EA; stroke-width: 1.6; }
  .include-line { stroke: #0284C7; stroke-width: 1.4; stroke-dasharray: 4 3; }
  .include-text { font-size: 9.5px; font-weight: bold; fill: #0284C7; }
</style>
</head>
<body>
  <div class="title">Figure 4.1: UML Use Case Diagram for MealMentor AI System</div>
  <div class="diagram-wrapper">

    <!-- PRIMARY ACTOR: USER -->
    <div class="actor-block actor-left">
      <svg class="stick-figure" viewBox="0 0 60 95">
        <!-- Head -->
        <circle cx="30" cy="18" r="14" fill="#EFF6FF" stroke="#2563EB" stroke-width="2.5" />
        <!-- Body -->
        <line x1="30" y1="32" x2="30" y2="65" stroke="#2563EB" stroke-width="2.5" />
        <!-- Arms -->
        <line x1="10" y1="44" x2="50" y2="44" stroke="#2563EB" stroke-width="2.5" />
        <!-- Left Leg -->
        <line x1="30" y1="65" x2="14" y2="92" stroke="#2563EB" stroke-width="2.5" />
        <!-- Right Leg -->
        <line x1="30" y1="65" x2="46" y2="92" stroke="#2563EB" stroke-width="2.5" />
      </svg>
      <div class="actor-title">Registered User</div>
      <div class="actor-subtitle">(Mobile App / Patient)</div>
    </div>

    <!-- SYSTEM BOUNDARY -->
    <div class="system-boundary">
      <div class="boundary-badge">MealMentor AI System Boundary</div>

      <!-- Left Column Use Cases (User Centric) -->
      <div class="use-case" id="uc1" style="left: 30px; top: 38px;">UC1: Register & Authenticate (JWT)</div>
      <div class="use-case" id="uc2" style="left: 30px; top: 110px;">UC2: Configure Health Goals & Allergies</div>
      <div class="use-case" id="uc3" style="left: 30px; top: 184px;">UC3: Capture / Upload Food Photograph</div>
      <div class="use-case" id="uc4" style="left: 30px; top: 260px;">UC4: Review & Edit Detected Portions</div>
      <div class="use-case" id="uc5" style="left: 30px; top: 336px;">UC5: Save Meal to Daily Journal</div>
      <div class="use-case" id="uc6" style="left: 30px; top: 412px;">UC6: View Caloric & Macro Budget</div>
      <div class="use-case" id="uc7" style="left: 30px; top: 488px;">UC7: Upload Medical Lab Report (PDF)</div>
      <div class="use-case" id="uc8" style="left: 30px; top: 562px;">UC8: Consult Context-Aware AI Dietitian</div>
      <div class="use-case" id="uc9" style="left: 30px; top: 636px;">UC9: View Historical Analytics & Trends</div>

      <!-- Right Column Use Cases (AI / Cloud Engine) -->
      <div class="use-case ai" id="uc10" style="right: 30px; top: 130px;">UC10: Visual Food Recognition & Segmentation</div>
      <div class="use-case ai" id="uc11" style="right: 30px; top: 220px;">UC11: Automated Calorie & Macro Estimation</div>
      <div class="use-case ai" id="uc12" style="right: 30px; top: 450px;">UC12: Extract Clinical Biomarkers (OCR)</div>
      <div class="use-case ai" id="uc13" style="right: 30px; top: 560px;">UC13: Conversational Reasoning Engine</div>
    </div>

    <!-- SECONDARY ACTOR: CLOUD AI ENGINE -->
    <div class="actor-block actor-right">
      <svg class="stick-figure" viewBox="0 0 60 95">
        <!-- Robot Head -->
        <rect x="15" y="6" width="30" height="24" rx="4" fill="#FAF5FF" stroke="#9333EA" stroke-width="2.2" />
        <circle cx="23" cy="18" r="3" fill="#9333EA" />
        <circle cx="37" cy="18" r="3" fill="#9333EA" />
        <line x1="30" y1="2" x2="30" y2="6" stroke="#9333EA" stroke-width="2" />
        <!-- Body -->
        <line x1="30" y1="30" x2="30" y2="65" stroke="#9333EA" stroke-width="2.5" />
        <!-- Arms -->
        <line x1="10" y1="44" x2="50" y2="44" stroke="#9333EA" stroke-width="2.5" />
        <!-- Legs -->
        <line x1="30" y1="65" x2="15" y2="92" stroke="#9333EA" stroke-width="2.5" />
        <line x1="30" y1="65" x2="45" y2="92" stroke="#9333EA" stroke-width="2.5" />
      </svg>
      <div class="actor-title" style="color:#7E22CE;">Cloud AI Engine</div>
      <div class="actor-subtitle">(Azure OpenAI & Gemini)</div>
    </div>

    <!-- SVG CONNECTIONS -->
    <svg class="connections">
      <defs>
        <marker id="arrow" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 1 L 8 5 L 0 9 z" fill="#0284C7" />
        </marker>
      </defs>

      <!-- User Association Lines (Actor Center: X=130, Y=340) -->
      <!-- UC1 (X=270, Y=92) -->
      <line x1="130" y1="340" x2="270" y2="92" class="assoc-line" />
      <!-- UC2 (X=270, Y=164) -->
      <line x1="130" y1="340" x2="270" y2="164" class="assoc-line" />
      <!-- UC3 (X=270, Y=238) -->
      <line x1="130" y1="340" x2="270" y2="238" class="assoc-line" />
      <!-- UC4 (X=270, Y=314) -->
      <line x1="130" y1="340" x2="270" y2="314" class="assoc-line" />
      <!-- UC5 (X=270, Y=390) -->
      <line x1="130" y1="340" x2="270" y2="390" class="assoc-line" />
      <!-- UC6 (X=270, Y=466) -->
      <line x1="130" y1="340" x2="270" y2="466" class="assoc-line" />
      <!-- UC7 (X=270, Y=542) -->
      <line x1="130" y1="340" x2="270" y2="542" class="assoc-line" />
      <!-- UC8 (X=270, Y=616) -->
      <line x1="130" y1="340" x2="270" y2="616" class="assoc-line" />
      <!-- UC9 (X=270, Y=690) -->
      <line x1="130" y1="340" x2="270" y2="690" class="assoc-line" />

      <!-- AI Engine Association Lines (Actor Center: X=1010, Y=340) -->
      <!-- UC10 (X=870, Y=184) -->
      <line x1="1010" y1="340" x2="870" y2="184" class="ai-assoc-line" />
      <!-- UC11 (X=870, Y=274) -->
      <line x1="1010" y1="340" x2="870" y2="274" class="ai-assoc-line" />
      <!-- UC12 (X=870, Y=504) -->
      <line x1="1010" y1="340" x2="870" y2="504" class="ai-assoc-line" />
      <!-- UC13 (X=870, Y=614) -->
      <line x1="1010" y1="340" x2="870" y2="614" class="ai-assoc-line" />

      <!-- <<include>> relationships inside boundary -->
      <!-- UC3 (left: 540, Y: 238) to UC10 (left: 600, Y: 184) -->
      <line x1="540" y1="238" x2="598" y2="188" class="include-line" marker-end="url(#arrow)" />
      <text x="510" y="200" class="include-text">&laquo;include&raquo;</text>

      <!-- UC10 (X=735, Y=208) to UC11 (X=735, Y=250) -->
      <line x1="735" y1="208" x2="735" y2="248" class="include-line" marker-end="url(#arrow)" />
      <text x="742" y="235" class="include-text">&laquo;include&raquo;</text>

      <!-- UC7 (X=540, Y=542) to UC12 (X=600, Y=504) -->
      <line x1="540" y1="542" x2="598" y2="508" class="include-line" marker-end="url(#arrow)" />
      <text x="515" y="520" class="include-text">&laquo;include&raquo;</text>

      <!-- UC8 (X=540, Y=616) to UC13 (X=600, Y=614) -->
      <line x1="540" y1="616" x2="598" y2="614" class="include-line" marker-end="url(#arrow)" />
      <text x="546" y="606" class="include-text">&laquo;include&raquo;</text>
    </svg>

  </div>
</body>
</html>
"""

# ==============================================================================
# 2. SEQUENCE DIAGRAM (Fully detailed, complete height, all 17 messages)
# ==============================================================================
sequence_html = """<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; font-family: 'Segoe UI', Arial, sans-serif; }
  body { padding: 25px; background: #ffffff; width: 1220px; }
  .title { text-align: center; font-size: 20px; font-weight: bold; color: #0F172A; margin-bottom: 20px; }

  .seq-diagram-box {
    position: relative; width: 1170px; height: 1040px;
    border: 1.5px solid #CBD5E1; border-radius: 12px; background: #FAFAFA;
    padding: 20px 10px;
  }

  /* ACTORS HEADER */
  .actor-box {
    position: absolute; top: 20px; width: 180px; height: 50px; border-radius: 8px;
    color: #FFFFFF; font-size: 13px; font-weight: bold;
    display: flex; flex-direction: column; align-items: center; justify-content: center;
    box-shadow: 0 3px 6px rgba(0,0,0,0.1); z-index: 10;
  }
  .actor-box .sub { font-size: 10px; font-weight: normal; opacity: 0.85; margin-top: 2px; }

  .act-user    { left: 30px;  background: #1E293B; }
  .act-client  { left: 270px; background: #2563EB; }
  .act-express { left: 510px; background: #475569; }
  .act-ai      { left: 750px; background: #7C3AED; }
  .act-db      { left: 970px; background: #059669; }

  /* LIFELINES */
  .lifeline {
    position: absolute; top: 70px; bottom: 30px; width: 2px;
    border-left: 2px dashed #94A3B8; z-index: 1;
  }
  .ll-user    { left: 120px; }
  .ll-client  { left: 360px; }
  .ll-express { left: 600px; }
  .ll-ai      { left: 840px; }
  .ll-db      { left: 1060px; }

  /* ACTIVATION BARS */
  .act-bar {
    position: absolute; width: 14px; border-radius: 3px; z-index: 3;
    background: #FFFFFF; border: 1.5px solid #2563EB;
  }
  .bar-user    { left: 113px; border-color: #1E293B; }
  .bar-client  { left: 353px; border-color: #2563EB; }
  .bar-express { left: 593px; border-color: #475569; }
  .bar-ai      { left: 833px; border-color: #7C3AED; }
  .bar-db      { left: 1053px; border-color: #059669; }

  /* MESSAGE ROWS */
  .msg-row {
    position: absolute; left: 0; right: 0; height: 26px; z-index: 5;
  }
  .msg-line {
    position: absolute; top: 12px; height: 2px; background: #2563EB;
  }
  .msg-line.dashed {
    background: none; border-top: 2px dashed #059669;
  }
  .msg-arrow-right {
    position: absolute; right: -1px; top: -5px;
    border-top: 6px solid transparent; border-bottom: 6px solid transparent;
    border-left: 8px solid #2563EB;
  }
  .msg-arrow-left {
    position: absolute; left: -1px; top: -5px;
    border-top: 6px solid transparent; border-bottom: 6px solid transparent;
    border-right: 8px solid #059669;
  }
  .msg-text {
    position: absolute; top: -14px; font-size: 11px; font-weight: 600;
    color: #0F172A; background: #FAFAFA; padding: 0 6px; white-space: nowrap;
  }
  .msg-text.green { color: #047857; }
</style>
</head>
<body>
  <div class="title">Figure 4.3: Detailed Sequence Diagram of AI Food Logging &amp; Nutrition Estimation</div>
  <div class="seq-diagram-box">

    <!-- ACTORS -->
    <div class="actor-box act-user">
      <span>👤 User (App)</span>
      <span class="sub">Mobile Patient / Client</span>
    </div>
    <div class="actor-box act-client">
      <span>📱 React Native Client</span>
      <span class="sub">Expo Frontend App</span>
    </div>
    <div class="actor-box act-express">
      <span>⚙️ Express API Gateway</span>
      <span class="sub">Node.js Controller Service</span>
    </div>
    <div class="actor-box act-ai">
      <span>🤖 Azure OpenAI / Gemini</span>
      <span class="sub">Multimodal GPT-4o Vision</span>
    </div>
    <div class="actor-box act-db">
      <span>🗄️ PostgreSQL Database</span>
      <span class="sub">pgvector + Relational Store</span>
    </div>

    <!-- LIFELINES -->
    <div class="lifeline ll-user"></div>
    <div class="lifeline ll-client"></div>
    <div class="lifeline ll-express"></div>
    <div class="lifeline ll-ai"></div>
    <div class="lifeline ll-db"></div>

    <!-- ACTIVATION BARS -->
    <div class="act-bar bar-user" style="top: 95px; height: 35px;"></div>
    <div class="act-bar bar-client" style="top: 100px; height: 90px;"></div>
    <div class="act-bar bar-express" style="top: 195px; height: 180px;"></div>
    <div class="act-bar bar-ai" style="top: 250px; height: 95px;"></div>
    <div class="act-bar bar-client" style="top: 385px; height: 155px;"></div>
    <div class="act-bar bar-user" style="top: 450px; height: 80px;"></div>
    <div class="act-bar bar-client" style="top: 540px; height: 70px;"></div>
    <div class="act-bar bar-express" style="top: 610px; height: 310px;"></div>
    <div class="act-bar bar-db" style="top: 660px; height: 210px;"></div>
    <div class="act-bar bar-client" style="top: 930px; height: 75px;"></div>
    <div class="act-bar bar-user" style="top: 980px; height: 40px;"></div>

    <!-- MESSAGES (17 STEPS) -->

    <!-- Step 1: User -> Client -->
    <div class="msg-row" style="top: 95px;">
      <div class="msg-line" style="left: 120px; width: 240px;">
        <div class="msg-arrow-right"></div>
        <span class="msg-text" style="left: 10px;">1. Taps "Capture Meal" &amp; snaps food photo</span>
      </div>
    </div>

    <!-- Step 2: Client self-call -->
    <div class="msg-row" style="top: 140px;">
      <svg style="position:absolute; left: 360px; top: 0; width: 140px; height: 36px; overflow:visible;">
        <path d="M 0 0 L 35 0 L 35 24 L 6 24" fill="none" stroke="#2563EB" stroke-width="2" />
        <path d="M 6 20 L 0 24 L 6 28 Z" fill="#2563EB" />
      </svg>
      <span class="msg-text" style="left: 400px; top: 4px;">2. Compress image &amp; cache preview</span>
    </div>

    <!-- Step 3: Client -> Express -->
    <div class="msg-row" style="top: 195px;">
      <div class="msg-line" style="left: 360px; width: 240px;">
        <div class="msg-arrow-right"></div>
        <span class="msg-text" style="left: 10px;">3. POST /api/meals/scan (image buffer + Bearer JWT)</span>
      </div>
    </div>

    <!-- Step 4: Express self-call -->
    <div class="msg-row" style="top: 235px;">
      <svg style="position:absolute; left: 600px; top: 0; width: 140px; height: 32px; overflow:visible;">
        <path d="M 0 0 L 35 0 L 35 22 L 6 22" fill="none" stroke="#475569" stroke-width="2" />
        <path d="M 6 18 L 0 22 L 6 26 Z" fill="#475569" />
      </svg>
      <span class="msg-text" style="left: 640px; top: 2px;">4. Verify JWT token &amp; rate limit</span>
    </div>

    <!-- Step 5: Express -> AI Engine -->
    <div class="msg-row" style="top: 280px;">
      <div class="msg-line" style="left: 600px; width: 240px;">
        <div class="msg-arrow-right"></div>
        <span class="msg-text" style="left: 10px;">5. Prompt Vision API (Image Buffer + JSON Schema)</span>
      </div>
    </div>

    <!-- Step 6: AI self-call -->
    <div class="msg-row" style="top: 315px;">
      <svg style="position:absolute; left: 840px; top: 0; width: 150px; height: 32px; overflow:visible;">
        <path d="M 0 0 L 35 0 L 35 22 L 6 22" fill="none" stroke="#7C3AED" stroke-width="2" />
        <path d="M 6 18 L 0 22 L 6 26 Z" fill="#7C3AED" />
      </svg>
      <span class="msg-text" style="left: 880px; top: 2px; color:#6D28D9;">6. Segment dishes &amp; compute macros</span>
    </div>

    <!-- Step 7: AI -> Express (return) -->
    <div class="msg-row" style="top: 355px;">
      <div class="msg-line dashed" style="left: 600px; width: 240px;">
        <div class="msg-arrow-left"></div>
        <span class="msg-text green" style="left: 12px;">7. Structured JSON (items, portions, calories, macros)</span>
      </div>
    </div>

    <!-- Step 8: Express -> Client (return) -->
    <div class="msg-row" style="top: 395px;">
      <div class="msg-line dashed" style="left: 360px; width: 240px;">
        <div class="msg-arrow-left"></div>
        <span class="msg-text green" style="left: 14px;">8. HTTP 200 OK (Detected meal breakdown)</span>
      </div>
    </div>

    <!-- Step 9: Client -> User -->
    <div class="msg-row" style="top: 440px;">
      <div class="msg-line" style="left: 120px; width: 240px;">
        <div class="msg-arrow-left"></div>
        <span class="msg-text" style="left: 10px;">9. Render Meal Confirmation screen with editable portions</span>
      </div>
    </div>

    <!-- Step 10: User -> Client -->
    <div class="msg-row" style="top: 500px;">
      <div class="msg-line" style="left: 120px; width: 240px;">
        <div class="msg-arrow-right"></div>
        <span class="msg-text" style="left: 10px;">10. Adjust quantities (e.g. 150g Paneer, 2 Rotis) &amp; tap Save</span>
      </div>
    </div>

    <!-- Step 11: Client -> Express -->
    <div class="msg-row" style="top: 560px;">
      <div class="msg-line" style="left: 360px; width: 240px;">
        <div class="msg-arrow-right"></div>
        <span class="msg-text" style="left: 10px;">11. POST /api/meals/confirm (verified food items payload)</span>
      </div>
    </div>

    <!-- Step 12: Express -> DB (BEGIN) -->
    <div class="msg-row" style="top: 615px;">
      <div class="msg-line" style="left: 600px; width: 460px;">
        <div class="msg-arrow-right"></div>
        <span class="msg-text" style="left: 80px;">12. BEGIN SQL TRANSACTION</span>
      </div>
    </div>

    <!-- Step 13: Express -> DB (INSERT) -->
    <div class="msg-row" style="top: 665px;">
      <div class="msg-line" style="left: 600px; width: 460px;">
        <div class="msg-arrow-right"></div>
        <span class="msg-text" style="left: 60px;">13. INSERT INTO meals (...) &amp; INSERT INTO nutrition_entries (...)</span>
      </div>
    </div>

    <!-- Step 14: Express -> DB (UPSERT) -->
    <div class="msg-row" style="top: 715px;">
      <div class="msg-line" style="left: 600px; width: 460px;">
        <div class="msg-arrow-right"></div>
        <span class="msg-text" style="left: 60px;">14. UPSERT INTO daily_summaries (recalculate daily balance)</span>
      </div>
    </div>

    <!-- Step 15: DB -> Express (COMMIT) -->
    <div class="msg-row" style="top: 775px;">
      <div class="msg-line dashed" style="left: 600px; width: 460px;">
        <div class="msg-arrow-left"></div>
        <span class="msg-text green" style="left: 90px;">15. COMMIT TRANSACTION (records committed successfully)</span>
      </div>
    </div>

    <!-- Step 16: Express -> Client -->
    <div class="msg-row" style="top: 840px;">
      <div class="msg-line dashed" style="left: 360px; width: 240px;">
        <div class="msg-arrow-left"></div>
        <span class="msg-text green" style="left: 14px;">16. HTTP 201 Created (Meal saved &amp; updated totals)</span>
      </div>
    </div>

    <!-- Step 17: Client -> User -->
    <div class="msg-row" style="top: 920px;">
      <div class="msg-line" style="left: 120px; width: 240px;">
        <div class="msg-arrow-left"></div>
        <span class="msg-text" style="left: 10px;">17. Re-render Dashboard (update SVG calorie ring &amp; macro bars)</span>
      </div>
    </div>

  </div>
</body>
</html>
"""

# ==============================================================================
# 3. ENTITY RELATIONSHIP DIAGRAM (All 6 tables, PK/FK, strict explicit connections)
# ==============================================================================
erd_html = """<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; font-family: 'Segoe UI', Arial, sans-serif; }
  body { padding: 25px; background: #ffffff; width: 1240px; height: 860px; position: relative; }
  .title { text-align: center; font-size: 20px; font-weight: bold; color: #0F172A; margin-bottom: 25px; }

  .erd-canvas {
    position: relative; width: 1190px; height: 760px;
    border: 1.5px solid #CBD5E1; border-radius: 12px; background: #FAFAFA;
  }

  .entity-card {
    position: absolute; background: #FFFFFF; border: 1.8px solid #CBD5E1;
    border-radius: 8px; overflow: hidden; box-shadow: 0 4px 10px rgba(0,0,0,0.06);
    z-index: 10;
  }
  .entity-header {
    color: #FFFFFF; padding: 7px 12px; font-size: 13px; font-weight: bold;
    display: flex; justify-content: space-between; align-items: center;
  }
  .header-slate { background: #1E293B; }
  .header-blue  { background: #2563EB; }
  .header-amber { background: #D97706; }
  .header-teal  { background: #0D9488; }
  .header-rose  { background: #E11D48; }
  .header-purple{ background: #7C3AED; }

  .entity-fields {
    padding: 8px 12px; font-size: 11.5px; line-height: 1.6; color: #1E293B;
  }
  .pk { font-weight: bold; color: #DC2626; margin-right: 4px; }
  .fk { font-weight: bold; color: #2563EB; margin-right: 4px; }
  .type { color: #64748B; font-size: 10px; margin-left: 6px; }

  /* SVG RELATIONS */
  svg.erd-svg {
    position: absolute; top: 0; left: 0; width: 1190px; height: 760px;
    pointer-events: none; z-index: 5;
  }
  .rel-line { stroke: #475569; stroke-width: 1.8; fill: none; }
  .card-label {
    font-size: 11px; font-weight: bold; fill: #0F172A;
  }
  .card-pill {
    font-size: 10.5px; font-weight: bold; fill: #1E293B;
  }
</style>
</head>
<body>
  <div class="title">Figure 4.4: Entity Relationship Diagram (PostgreSQL + pgvector Schema)</div>
  <div class="erd-canvas">

    <!-- 1. USERS TABLE (Central Core Entity) -->
    <div class="entity-card" style="left: 40px; top: 120px; width: 280px;">
      <div class="entity-header header-slate">
        <span>USERS</span><span>1</span>
      </div>
      <div class="entity-fields">
        <div><span class="pk">PK</span>id <span class="type">UUID</span></div>
        <div>email <span class="type">VARCHAR(255) UNIQUE</span></div>
        <div>password_hash <span class="type">VARCHAR(255)</span></div>
        <div>age <span class="type">INT</span></div>
        <div>height, weight <span class="type">NUMERIC(5,2)</span></div>
        <div>goals <span class="type">VARCHAR(50)</span></div>
        <div>dietary_preferences <span class="type">TEXT[]</span></div>
        <div>allergies <span class="type">TEXT[]</span></div>
        <div>health_conditions <span class="type">TEXT[]</span></div>
        <div>profile_embedding <span class="type">vector(1536)</span></div>
        <div>created_at <span class="type">TIMESTAMP</span></div>
      </div>
    </div>

    <!-- 2. MEALS TABLE (Top Center) -->
    <div class="entity-card" style="left: 450px; top: 40px; width: 280px;">
      <div class="entity-header header-blue">
        <span>MEALS</span><span>N</span>
      </div>
      <div class="entity-fields">
        <div><span class="pk">PK</span>id <span class="type">UUID</span></div>
        <div><span class="fk">FK</span>user_id <span class="type">UUID &rarr; users(id)</span></div>
        <div>meal_type <span class="type">VARCHAR(50)</span></div>
        <div>name <span class="type">VARCHAR(255)</span></div>
        <div>image_url <span class="type">TEXT</span></div>
        <div>logged_at <span class="type">TIMESTAMP</span></div>
      </div>
    </div>

    <!-- 3. NUTRITION_ENTRIES TABLE (Top Right) -->
    <div class="entity-card" style="left: 860px; top: 40px; width: 290px;">
      <div class="entity-header header-amber">
        <span>NUTRITION_ENTRIES</span><span>N</span>
      </div>
      <div class="entity-fields">
        <div><span class="pk">PK</span>id <span class="type">UUID</span></div>
        <div><span class="fk">FK</span>meal_id <span class="type">UUID &rarr; meals(id)</span></div>
        <div>food_name <span class="type">VARCHAR(255)</span></div>
        <div>calories <span class="type">INT</span></div>
        <div>protein, carbs, fat <span class="type">NUMERIC(5,2)</span></div>
        <div>vitamins, minerals <span class="type">JSONB</span></div>
      </div>
    </div>

    <!-- 4. DAILY_SUMMARIES TABLE (Middle Right) -->
    <div class="entity-card" style="left: 450px; top: 290px; width: 280px;">
      <div class="entity-header header-teal">
        <span>DAILY_SUMMARIES</span><span>N</span>
      </div>
      <div class="entity-fields">
        <div><span class="pk">PK</span>id <span class="type">UUID</span></div>
        <div><span class="fk">FK</span>user_id <span class="type">UUID &rarr; users(id)</span></div>
        <div>date <span class="type">DATE (UNIQUE with user_id)</span></div>
        <div>total_calories <span class="type">INT</span></div>
        <div>total_protein, carbs, fat <span class="type">NUMERIC(6,2)</span></div>
      </div>
    </div>

    <!-- 5. HEALTH_REPORTS TABLE (Bottom Center) -->
    <div class="entity-card" style="left: 450px; top: 510px; width: 280px;">
      <div class="entity-header header-rose">
        <span>HEALTH_REPORTS</span><span>N</span>
      </div>
      <div class="entity-fields">
        <div><span class="pk">PK</span>id <span class="type">UUID</span></div>
        <div><span class="fk">FK</span>user_id <span class="type">UUID &rarr; users(id)</span></div>
        <div>file_url <span class="type">TEXT</span></div>
        <div>parsed_data <span class="type">JSONB</span></div>
        <div>uploaded_at <span class="type">TIMESTAMP</span></div>
      </div>
    </div>

    <!-- 6. CHAT_MESSAGES TABLE (Bottom Right) -->
    <div class="entity-card" style="left: 860px; top: 510px; width: 290px;">
      <div class="entity-header header-purple">
        <span>CHAT_MESSAGES</span><span>N</span>
      </div>
      <div class="entity-fields">
        <div><span class="pk">PK</span>id <span class="type">UUID</span></div>
        <div><span class="fk">FK</span>user_id <span class="type">UUID &rarr; users(id)</span></div>
        <div>role <span class="type">VARCHAR(20) ('user','assistant')</span></div>
        <div>content <span class="type">TEXT</span></div>
        <div>created_at <span class="type">TIMESTAMP</span></div>
      </div>
    </div>

    <!-- SVG CONNECTIONS WITH CROW'S FOOT CARDINALITY -->
    <svg class="erd-svg">
      <!-- 1. USERS to MEALS (1 : N) -->
      <!-- USERS right edge at X=320, Y=140 -> MEALS left edge at X=450, Y=120 -->
      <path d="M 320 180 L 380 180 L 380 120 L 450 120" class="rel-line" />
      <text x="328" y="174" class="card-label">1</text>
      <text x="435" y="114" class="card-label">N</text>

      <!-- 2. MEALS to NUTRITION_ENTRIES (1 : N) -->
      <!-- MEALS right edge at X=730, Y=120 -> NUTRITION_ENTRIES left edge at X=860, Y=120 -->
      <line x1="730" y1="120" x2="860" y2="120" class="rel-line" />
      <text x="740" y="114" class="card-label">1</text>
      <text x="845" y="114" class="card-label">N</text>

      <!-- 3. USERS to DAILY_SUMMARIES (1 : N) -->
      <!-- USERS right edge at X=320, Y=260 -> DAILY_SUMMARIES left edge at X=450, Y=360 -->
      <path d="M 320 260 L 380 260 L 380 360 L 450 360" class="rel-line" />
      <text x="328" y="254" class="card-label">1</text>
      <text x="435" y="354" class="card-label">N</text>

      <!-- 4. USERS to HEALTH_REPORTS (1 : N) -->
      <!-- USERS right edge at X=320, Y=340 -> HEALTH_REPORTS left edge at X=450, Y=580 -->
      <path d="M 320 340 L 360 340 L 360 580 L 450 580" class="rel-line" />
      <text x="328" y="334" class="card-label">1</text>
      <text x="435" y="574" class="card-label">N</text>

      <!-- 5. USERS to CHAT_MESSAGES (1 : N) -->
      <!-- USERS bottom edge at X=180, Y=445 -> CHAT_MESSAGES bottom/left edge at X=860, Y=640 -->
      <path d="M 180 445 L 180 720 L 800 720 L 800 640 L 860 640" class="rel-line" />
      <text x="188" y="465" class="card-label">1</text>
      <text x="845" y="634" class="card-label">N</text>
    </svg>

  </div>
</body>
</html>
"""

with sync_playwright() as p:
    browser = p.chromium.launch()

    # 1. Use Case Diagram
    page = browser.new_page(viewport={'width': 1200, 'height': 860}, device_scale_factor=2.5)
    page.set_content(use_case_html)
    page.screenshot(path=os.path.join(output_dir, 'fig_4_1_use_case_diagram.png'))
    print("Rendered fig_4_1_use_case_diagram.png")
    page.close()

    # 2. Sequence Diagram
    page = browser.new_page(viewport={'width': 1220, 'height': 1100}, device_scale_factor=2.5)
    page.set_content(sequence_html)
    page.screenshot(path=os.path.join(output_dir, 'fig_4_3_sequence_diagram.png'))
    print("Rendered fig_4_3_sequence_diagram.png")
    page.close()

    # 3. ERD Diagram
    page = browser.new_page(viewport={'width': 1240, 'height': 860}, device_scale_factor=2.5)
    page.set_content(erd_html)
    page.screenshot(path=os.path.join(output_dir, 'fig_4_4_erd_diagram.png'))
    print("Rendered fig_4_4_erd_diagram.png")
    page.close()

    browser.close()

print("All 3 Chapter 4 diagrams regenerated successfully!")
