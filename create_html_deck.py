import os
import base64

def to_base64(filepath):
    if os.path.exists(filepath):
        with open(filepath, 'rb') as f:
            return base64.b64encode(f.read()).decode('utf-8')
    return ""

logo1_b64 = to_base64("logo_1.jpeg")
logo2_b64 = to_base64("logo_2.jpeg")
app_logo_b64 = to_base64("Minimal Teal Leaf Bowl Icon.png")

gantt_b64 = to_base64("diagrams/fig_3_1_gantt_chart.png")
erd_b64 = to_base64("diagrams/fig_4_4_erd_diagram.png")
dfd_b64 = to_base64("diagrams/fig_dfd_level2.png")
use_case_b64 = to_base64("diagrams/fig_4_1_use_case_diagram.png")
sequence_b64 = to_base64("diagrams/fig_4_3_sequence_diagram.png")

html = f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>MealMentor AI - Project Presentation (TYBSCIT Sem V)</title>
<style>
  * {{ box-sizing: border-box; margin: 0; padding: 0; }}
  body {{
    background: #0F172A;
    font-family: 'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, sans-serif;
    color: #1E293B;
    overflow-x: hidden;
  }}

  /* Top Navigation & Controls */
  .control-bar {{
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    height: 52px;
    background: rgba(15, 23, 42, 0.95);
    backdrop-filter: blur(10px);
    border-bottom: 1px solid rgba(255,255,255,0.1);
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0 24px;
    z-index: 1000;
  }}
  .control-title {{
    color: #F8FAFC;
    font-size: 14px;
    font-weight: 600;
    display: flex;
    align-items: center;
    gap: 10px;
  }}
  .control-badge {{
    background: #0D9488;
    color: #FFF;
    font-size: 10px;
    padding: 2px 8px;
    border-radius: 4px;
    font-weight: 700;
  }}
  .nav-buttons {{
    display: flex;
    align-items: center;
    gap: 12px;
  }}
  .btn {{
    background: #1E293B;
    color: #F8FAFC;
    border: 1px solid rgba(255,255,255,0.2);
    padding: 6px 14px;
    border-radius: 6px;
    font-size: 12.5px;
    font-weight: 600;
    cursor: pointer;
    transition: all 0.2s;
  }}
  .btn:hover {{
    background: #0D9488;
    border-color: #0D9488;
  }}
  .slide-counter {{
    color: #94A3B8;
    font-size: 13px;
    font-weight: 600;
    margin: 0 8px;
  }}

  /* Presentation Container */
  .deck-container {{
    margin-top: 60px;
    padding: 20px;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 30px;
  }}

  /* Individual Slide (16:9 Aspect Ratio) */
  .slide {{
    width: 1200px;
    height: 675px;
    background: #FFFFFF;
    border-radius: 14px;
    box-shadow: 0 10px 30px rgba(0,0,0,0.3);
    position: relative;
    overflow: hidden;
    display: flex;
    flex-direction: column;
    page-break-after: always;
  }}

  /* Slide Header Banner */
  .slide-header {{
    background: #0F172A;
    border-bottom: 3px solid #0D9488;
    padding: 14px 32px;
    display: flex;
    justify-content: space-between;
    align-items: center;
  }}
  .header-left {{
    display: flex;
    flex-direction: column;
  }}
  .header-tag {{
    color: #0D9488;
    font-size: 10.5px;
    font-weight: 700;
    letter-spacing: 0.8px;
    text-transform: uppercase;
  }}
  .header-title {{
    color: #F8FAFC;
    font-size: 20px;
    font-weight: 700;
    margin-top: 2px;
  }}
  .header-icon {{
    width: 36px;
    height: 36px;
    border-radius: 8px;
  }}

  /* Slide Content Body */
  .slide-body {{
    flex: 1;
    padding: 24px 36px;
    display: flex;
    gap: 24px;
    background: #FAFAFA;
  }}

  /* Left Content Card */
  .card-main {{
    flex: 1;
    background: #FFFFFF;
    border-radius: 10px;
    border: 1px solid #E2E8F0;
    padding: 22px 28px;
    box-shadow: 0 2px 8px rgba(0,0,0,0.03);
    display: flex;
    flex-direction: column;
    justify-content: center;
  }}

  /* Right Summary Card */
  .card-summary {{
    width: 320px;
    background: #F8FAFC;
    border-radius: 10px;
    border: 1.5px solid #0D9488;
    padding: 22px;
    box-shadow: 0 2px 8px rgba(13,148,136,0.06);
    display: flex;
    flex-direction: column;
  }}
  .summary-title {{
    color: #0D9488;
    font-size: 15px;
    font-weight: 700;
    margin-bottom: 14px;
    display: flex;
    align-items: center;
    gap: 6px;
  }}
  .summary-item {{
    color: #334155;
    font-size: 13px;
    line-height: 1.45;
    margin-bottom: 12px;
    display: flex;
    align-items: flex-start;
    gap: 8px;
  }}
  .summary-item span.chk {{
    color: #0D9488;
    font-weight: bold;
  }}

  /* Bullet Points (Strict: Circle bullet ●, 5-6 words per line) */
  .bullet-list {{
    list-style: none;
    display: flex;
    flex-direction: column;
    gap: 13px;
  }}
  .bullet-item {{
    font-size: 15.5px;
    color: #1E293B;
    display: flex;
    align-items: baseline;
    gap: 10px;
    line-height: 1.35;
  }}
  .bullet-dot {{
    color: #0D9488;
    font-size: 14px;
  }}

  /* Diagram Slide Layout */
  .diagram-frame {{
    flex: 1;
    background: #FFFFFF;
    border-radius: 10px;
    border: 1px solid #E2E8F0;
    padding: 12px;
    display: flex;
    align-items: center;
    justify-content: center;
  }}
  .diagram-img {{
    max-width: 100%;
    max-height: 520px;
    object-fit: contain;
    border-radius: 6px;
  }}

  /* Table Style for Test Cases */
  .test-table {{
    width: 100%;
    border-collapse: collapse;
    font-size: 12px;
  }}
  .test-table th {{
    background: #0F172A;
    color: #FFF;
    padding: 10px 12px;
    text-align: left;
    font-weight: 600;
  }}
  .test-table td {{
    padding: 9px 12px;
    border-bottom: 1px solid #E2E8F0;
    color: #334155;
  }}
  .test-table tr:nth-child(even) td {{
    background: #F8FAFC;
  }}
  .badge-pass {{
    background: #ECFDF5;
    color: #059669;
    font-weight: 700;
    padding: 3px 8px;
    border-radius: 4px;
    border: 1px solid #A7F3D0;
    display: inline-block;
  }}

  /* Print Styles */
  @media print {{
    .control-bar {{ display: none; }}
    .deck-container {{ margin-top: 0; padding: 0; gap: 0; }}
    .slide {{
      width: 100vw;
      height: 100vh;
      border-radius: 0;
      box-shadow: none;
      page-break-after: always;
    }}
  }}
</style>
</head>
<body>

<div class="control-bar">
  <div class="control-title">
    <span>MealMentor AI</span>
    <span class="control-badge">TYBSCIT SEM V</span>
    <span style="color:#94A3B8; font-size:12.5px; font-weight:normal;">Personalized Nutrition Analysis &amp; Diet Recommendation</span>
  </div>
  <div class="nav-buttons">
    <button class="btn" onclick="prevSlide()">◀ Previous</button>
    <span class="slide-counter" id="counter">Slide 1 of 14</span>
    <button class="btn" onclick="nextSlide()">Next ▶</button>
    <button class="btn" onclick="window.print()" style="background:#0D9488;">Print / Save PDF</button>
  </div>
</div>

<div class="deck-container">

  <!-- ==================== SLIDE 1: TITLE SLIDE ==================== -->
  <div class="slide" id="slide-1">
    <div style="flex:1; padding: 36px 48px; display:flex; flex-direction:column; justify-content:space-between; background:linear-gradient(135deg, #FFFFFF 0%, #F8FAFC 100%);">
      <!-- College Header with Logos -->
      <div style="display:flex; justify-content:space-between; align-items:center; border-bottom: 2px solid #E2E8F0; padding-bottom: 16px;">
        <img src="data:image/jpeg;base64,{logo1_b64}" style="height:76px; object-fit:contain;" alt="SVKM">
        <div style="text-align:center;">
          <div style="font-size:14px; color:#64748B;">Shri Vile Parle Kelavani Mandal’s</div>
          <div style="font-size:19px; font-weight:700; color:#0F172A; margin: 3px 0;">Usha Pravin Gandhi College of Arts, Science &amp; Commerce</div>
          <div style="font-size:13px; color:#0D9488; font-weight:600;">Department of Information Technology • Vile Parle (W), Mumbai</div>
        </div>
        <img src="data:image/jpeg;base64,{logo2_b64}" style="height:76px; object-fit:contain;" alt="UPG">
      </div>

      <!-- Project Title Block -->
      <div style="text-align:center; margin: 24px 0;">
        <div style="font-size:36px; font-weight:800; color:#0F172A; letter-spacing:-0.5px;">MealMentor AI</div>
        <div style="font-size:18px; font-weight:700; color:#0D9488; margin-top:6px;">Personalized Nutrition Analysis and Diet Recommendation Mobile Application</div>
        <div style="font-size:13px; color:#64748B; margin-top:8px;">A Field Project Report Submitted for Assessment in B.Sc. (Information Technology)</div>
      </div>

      <!-- Student & Guide Details Card -->
      <div style="display:flex; justify-content:space-between; background:#FFFFFF; border:1.5px solid #CBD5E1; border-radius:12px; padding:20px 32px; box-shadow:0 4px 12px rgba(0,0,0,0.04);">
        <div style="line-height:1.7;">
          <div style="font-size:12px; font-weight:700; color:#0D9488; text-transform:uppercase; letter-spacing:0.5px; margin-bottom:4px;">Learner Details</div>
          <div style="font-size:14.5px; color:#0F172A;"><strong>Name:</strong> Irfan Pathan</div>
          <div style="font-size:14.5px; color:#0F172A;"><strong>SAP ID:</strong> 53013240006</div>
          <div style="font-size:14.5px; color:#0F172A;"><strong>Class:</strong> TYBSCIT • Semester V</div>
        </div>
        <div style="line-height:1.7; text-align:right;">
          <div style="font-size:12px; font-weight:700; color:#0D9488; text-transform:uppercase; letter-spacing:0.5px; margin-bottom:4px;">Academic Mentorship</div>
          <div style="font-size:14.5px; color:#0F172A;"><strong>Guiding Teacher:</strong> Dr. Prashant Chaudhary</div>
          <div style="font-size:14.5px; color:#0F172A;"><strong>Course:</strong> B.Sc. Information Technology</div>
          <div style="font-size:14.5px; color:#0F172A;"><strong>Academic Year:</strong> 2024 – 2025</div>
        </div>
      </div>
    </div>
  </div>

  <!-- ==================== SLIDE 2: INDEX ==================== -->
  <div class="slide" id="slide-2">
    <div class="slide-header">
      <div class="header-left">
        <span class="header-tag">PROJECT AGENDA</span>
        <span class="header-title">Table of Contents (Index)</span>
      </div>
      <img src="data:image/png;base64,{app_logo_b64}" class="header-icon" alt="Logo">
    </div>
    <div class="slide-body">
      <div class="card-main" style="flex-direction:row; gap:20px; padding:20px 30px;">
        <div style="flex:1; display:flex; flex-direction:column; gap:12px;">
          <div style="display:flex; align-items:center; gap:12px; background:#F8FAFC; padding:10px 14px; border-radius:8px; border:1px solid #E2E8F0;">
            <span style="background:#0D9488; color:#FFF; font-weight:700; font-size:12px; padding:3px 8px; border-radius:4px;">01</span>
            <span style="font-size:14px; font-weight:600; color:#0F172A;">Introduction &amp; Background</span>
          </div>
          <div style="display:flex; align-items:center; gap:12px; background:#F8FAFC; padding:10px 14px; border-radius:8px; border:1px solid #E2E8F0;">
            <span style="background:#0D9488; color:#FFF; font-weight:700; font-size:12px; padding:3px 8px; border-radius:4px;">02</span>
            <span style="font-size:14px; font-weight:600; color:#0F172A;">Problem Statement</span>
          </div>
          <div style="display:flex; align-items:center; gap:12px; background:#F8FAFC; padding:10px 14px; border-radius:8px; border:1px solid #E2E8F0;">
            <span style="background:#0D9488; color:#FFF; font-weight:700; font-size:12px; padding:3px 8px; border-radius:4px;">03</span>
            <span style="font-size:14px; font-weight:600; color:#0F172A;">Survey of Technology Used</span>
          </div>
          <div style="display:flex; align-items:center; gap:12px; background:#F8FAFC; padding:10px 14px; border-radius:8px; border:1px solid #E2E8F0;">
            <span style="background:#0D9488; color:#FFF; font-weight:700; font-size:12px; padding:3px 8px; border-radius:4px;">04</span>
            <span style="font-size:14px; font-weight:600; color:#0F172A;">System Requirements (Functional)</span>
          </div>
          <div style="display:flex; align-items:center; gap:12px; background:#F8FAFC; padding:10px 14px; border-radius:8px; border:1px solid #E2E8F0;">
            <span style="background:#0D9488; color:#FFF; font-weight:700; font-size:12px; padding:3px 8px; border-radius:4px;">05</span>
            <span style="font-size:14px; font-weight:600; color:#0F172A;">Project Gantt Chart Timeline</span>
          </div>
          <div style="display:flex; align-items:center; gap:12px; background:#F8FAFC; padding:10px 14px; border-radius:8px; border:1px solid #E2E8F0;">
            <span style="background:#0D9488; color:#FFF; font-weight:700; font-size:12px; padding:3px 8px; border-radius:4px;">06</span>
            <span style="font-size:14px; font-weight:600; color:#0F172A;">Basic Architectural Modules</span>
          </div>
        </div>
        <div style="flex:1; display:flex; flex-direction:column; gap:12px;">
          <div style="display:flex; align-items:center; gap:12px; background:#F8FAFC; padding:10px 14px; border-radius:8px; border:1px solid #E2E8F0;">
            <span style="background:#0F172A; color:#FFF; font-weight:700; font-size:12px; padding:3px 8px; border-radius:4px;">07</span>
            <span style="font-size:14px; font-weight:600; color:#0F172A;">Entity Relationship (ER) Diagram</span>
          </div>
          <div style="display:flex; align-items:center; gap:12px; background:#F8FAFC; padding:10px 14px; border-radius:8px; border:1px solid #E2E8F0;">
            <span style="background:#0F172A; color:#FFF; font-weight:700; font-size:12px; padding:3px 8px; border-radius:4px;">08</span>
            <span style="font-size:14px; font-weight:600; color:#0F172A;">Data Flow Diagram (Level 2)</span>
          </div>
          <div style="display:flex; align-items:center; gap:12px; background:#F8FAFC; padding:10px 14px; border-radius:8px; border:1px solid #E2E8F0;">
            <span style="background:#0F172A; color:#FFF; font-weight:700; font-size:12px; padding:3px 8px; border-radius:4px;">09</span>
            <span style="font-size:14px; font-weight:600; color:#0F172A;">UML Use Case Diagram</span>
          </div>
          <div style="display:flex; align-items:center; gap:12px; background:#F8FAFC; padding:10px 14px; border-radius:8px; border:1px solid #E2E8F0;">
            <span style="background:#0F172A; color:#FFF; font-weight:700; font-size:12px; padding:3px 8px; border-radius:4px;">10</span>
            <span style="font-size:14px; font-weight:600; color:#0F172A;">UML Sequence Diagram</span>
          </div>
          <div style="display:flex; align-items:center; gap:12px; background:#F8FAFC; padding:10px 14px; border-radius:8px; border:1px solid #E2E8F0;">
            <span style="background:#0F172A; color:#FFF; font-weight:700; font-size:12px; padding:3px 8px; border-radius:4px;">11</span>
            <span style="font-size:14px; font-weight:600; color:#0F172A;">Frontend &amp; OAuth Test Cases</span>
          </div>
          <div style="display:flex; align-items:center; gap:12px; background:#F8FAFC; padding:10px 14px; border-radius:8px; border:1px solid #E2E8F0;">
            <span style="background:#0F172A; color:#FFF; font-weight:700; font-size:12px; padding:3px 8px; border-radius:4px;">12</span>
            <span style="font-size:14px; font-weight:600; color:#0F172A;">Project Demo &amp; Mobile Walkthrough</span>
          </div>
        </div>
      </div>
    </div>
  </div>

  <!-- ==================== SLIDE 3: INTRODUCTION & BACKGROUND ==================== -->
  <div class="slide" id="slide-3">
    <div class="slide-header">
      <div class="header-left">
        <span class="header-tag">01 • FOUNDATION</span>
        <span class="header-title">Introduction &amp; Background</span>
      </div>
      <img src="data:image/png;base64,{app_logo_b64}" class="header-icon" alt="Logo">
    </div>
    <div class="slide-body">
      <div class="card-main">
        <ul class="bullet-list">
          <li class="bullet-item"><span class="bullet-dot">●</span> Rapid rise in lifestyle chronic diseases.</li>
          <li class="bullet-item"><span class="bullet-dot">●</span> Manual food journaling causes user dropout.</li>
          <li class="bullet-item"><span class="bullet-dot">●</span> Existing apps lack Indian cuisine support.</li>
          <li class="bullet-item"><span class="bullet-dot">●</span> Computer vision enables automated meal recognition.</li>
          <li class="bullet-item"><span class="bullet-dot">●</span> Instant macronutrient analysis from single image.</li>
          <li class="bullet-item"><span class="bullet-dot">●</span> Clinical personalization tailored to Indian diets.</li>
          <li class="bullet-item"><span class="bullet-dot">●</span> Evidence based IFCT nutrition database integration.</li>
          <li class="bullet-item"><span class="bullet-dot">●</span> Mobile companion for daily dietary wellness.</li>
        </ul>
      </div>
      <div class="card-summary">
        <div class="summary-title">Clinical Focus</div>
        <div class="summary-item"><span class="chk">✔</span> Indian Food Composition Tables</div>
        <div class="summary-item"><span class="chk">✔</span> Mifflin-St Jeor Energy Equation</div>
        <div class="summary-item"><span class="chk">✔</span> Real-time Glycemic Warnings</div>
        <div class="summary-item"><span class="chk">✔</span> Continuous Macro Tracking</div>
        <div class="summary-item"><span class="chk">✔</span> Multimodal Vision AI Engine</div>
      </div>
    </div>
  </div>

  <!-- ==================== SLIDE 4: PROBLEM STATEMENT ==================== -->
  <div class="slide" id="slide-4">
    <div class="slide-header">
      <div class="header-left">
        <span class="header-tag">02 • CHALLENGES ADDRESSED</span>
        <span class="header-title">Problem Statement</span>
      </div>
      <img src="data:image/png;base64,{app_logo_b64}" class="header-icon" alt="Logo">
    </div>
    <div class="slide-body">
      <div class="card-main">
        <ul class="bullet-list">
          <li class="bullet-item"><span class="bullet-dot">●</span> Manual calorie logging is highly tedious.</li>
          <li class="bullet-item"><span class="bullet-dot">●</span> Complex mixed Indian dishes defy estimation.</li>
          <li class="bullet-item"><span class="bullet-dot">●</span> High user attrition in tracking applications.</li>
          <li class="bullet-item"><span class="bullet-dot">●</span> Lack of real-time clinical macronutrient feedback.</li>
          <li class="bullet-item"><span class="bullet-dot">●</span> Absence of culturally aware dietary advice.</li>
          <li class="bullet-item"><span class="bullet-dot">●</span> No conversational guidance during meal selection.</li>
          <li class="bullet-item"><span class="bullet-dot">●</span> Poor adherence among diabetic cardiac patients.</li>
          <li class="bullet-item"><span class="bullet-dot">●</span> Need for unified seamless mobile tracker.</li>
        </ul>
      </div>
      <div class="card-summary">
        <div class="summary-title">Identified Gaps</div>
        <div class="summary-item"><span class="chk">✔</span> Manual Portions Inaccuracy: &gt;40%</div>
        <div class="summary-item"><span class="chk">✔</span> Generic Western Food Databases</div>
        <div class="summary-item"><span class="chk">✔</span> Lack of Glycemic Index Context</div>
        <div class="summary-item"><span class="chk">✔</span> Zero Conversational Mentorship</div>
        <div class="summary-item"><span class="chk">✔</span> Disjointed Health Record Keeping</div>
      </div>
    </div>
  </div>

  <!-- ==================== SLIDE 5: SURVEY OF TECHNOLOGY ==================== -->
  <div class="slide" id="slide-5">
    <div class="slide-header">
      <div class="header-left">
        <span class="header-tag">03 • ARCHITECTURE &amp; TOOLS</span>
        <span class="header-title">Survey of Technology Used</span>
      </div>
      <img src="data:image/png;base64,{app_logo_b64}" class="header-icon" alt="Logo">
    </div>
    <div class="slide-body">
      <div class="card-main">
        <ul class="bullet-list">
          <li class="bullet-item"><span class="bullet-dot">●</span> React Native for cross-platform mobile client.</li>
          <li class="bullet-item"><span class="bullet-dot">●</span> Expo framework for native sensor runtime.</li>
          <li class="bullet-item"><span class="bullet-dot">●</span> Google Gemini Vision for multimodal recognition.</li>
          <li class="bullet-item"><span class="bullet-dot">●</span> Firebase Authentication for secure Google OAuth.</li>
          <li class="bullet-item"><span class="bullet-dot">●</span> Cloud Firestore for clinical database persistence.</li>
          <li class="bullet-item"><span class="bullet-dot">●</span> Node.js Express for microservice API orchestration.</li>
          <li class="bullet-item"><span class="bullet-dot">●</span> IFCT 2017 for authentic nutrient mapping.</li>
          <li class="bullet-item"><span class="bullet-dot">●</span> Jest and Detox for automated testing.</li>
        </ul>
      </div>
      <div class="card-summary">
        <div class="summary-title">Tech Stack Highlights</div>
        <div class="summary-item"><span class="chk">✔</span> Frontend: React Native / Expo 54</div>
        <div class="summary-item"><span class="chk">✔</span> AI Vision: Gemini 1.5 Multimodal</div>
        <div class="summary-item"><span class="chk">✔</span> Cloud: Firebase &amp; Cloud Firestore</div>
        <div class="summary-item"><span class="chk">✔</span> Backend: Node.js &amp; REST APIs</div>
        <div class="summary-item"><span class="chk">✔</span> Standard: RFC 7636 PKCE OAuth</div>
      </div>
    </div>
  </div>

  <!-- ==================== SLIDE 6: SYSTEM REQUIREMENTS ==================== -->
  <div class="slide" id="slide-6">
    <div class="slide-header">
      <div class="header-left">
        <span class="header-tag">04 • SPECIFICATIONS</span>
        <span class="header-title">System Requirements (Functional)</span>
      </div>
      <img src="data:image/png;base64,{app_logo_b64}" class="header-icon" alt="Logo">
    </div>
    <div class="slide-body">
      <div class="card-main">
        <ul class="bullet-list">
          <li class="bullet-item"><span class="bullet-dot">●</span> Capture and compress meal photographs directly.</li>
          <li class="bullet-item"><span class="bullet-dot">●</span> Detect and itemize multiple Indian dishes.</li>
          <li class="bullet-item"><span class="bullet-dot">●</span> Compute calories and macronutrient ratios instantly.</li>
          <li class="bullet-item"><span class="bullet-dot">●</span> Provide conversational diet advice via chat.</li>
          <li class="bullet-item"><span class="bullet-dot">●</span> Calculate daily BMR and caloric budgets.</li>
          <li class="bullet-item"><span class="bullet-dot">●</span> Store historical meal logs in Firestore.</li>
          <li class="bullet-item"><span class="bullet-dot">●</span> Generate clinical alerts for high sodium.</li>
          <li class="bullet-item"><span class="bullet-dot">●</span> Support seamless Google OAuth account authentication.</li>
        </ul>
      </div>
      <div class="card-summary">
        <div class="summary-title">System Parameters</div>
        <div class="summary-item"><span class="chk">✔</span> Image Analysis Latency: &lt; 2.5s</div>
        <div class="summary-item"><span class="chk">✔</span> Recognition Accuracy: &gt; 88%</div>
        <div class="summary-item"><span class="chk">✔</span> Offline Fallback: Local Cache</div>
        <div class="summary-item"><span class="chk">✔</span> Platform: iOS 15+ &amp; Android 9+</div>
        <div class="summary-item"><span class="chk">✔</span> Security: Firebase Security Rules</div>
      </div>
    </div>
  </div>

  <!-- ==================== SLIDE 7: GANTT CHART ==================== -->
  <div class="slide" id="slide-7">
    <div class="slide-header">
      <div class="header-left">
        <span class="header-tag">05 • PROJECT LIFECYCLE</span>
        <span class="header-title">Project Timeline (Gantt Chart)</span>
      </div>
      <img src="data:image/png;base64,{app_logo_b64}" class="header-icon" alt="Logo">
    </div>
    <div class="slide-body">
      <div class="diagram-frame">
        <img src="data:image/png;base64,{gantt_b64}" class="diagram-img" alt="Gantt Chart">
      </div>
      <div class="card-summary" style="width:340px;">
        <div class="summary-title">Phased Milestones</div>
        <div class="summary-item"><span class="chk">●</span> Literature review and requirement analysis</div>
        <div class="summary-item"><span class="chk">●</span> System design and UML modeling</div>
        <div class="summary-item"><span class="chk">●</span> Gemini multimodal backend service pipeline</div>
        <div class="summary-item"><span class="chk">●</span> React Native mobile screen engineering</div>
        <div class="summary-item"><span class="chk">●</span> Firebase OAuth and database rules</div>
        <div class="summary-item"><span class="chk">●</span> Functional verification and test execution</div>
        <div class="summary-item"><span class="chk">●</span> Final assessment and documentation delivery</div>
      </div>
    </div>
  </div>

  <!-- ==================== SLIDE 8: BASIC MODULES ==================== -->
  <div class="slide" id="slide-8">
    <div class="slide-header">
      <div class="header-left">
        <span class="header-tag">06 • CORE MODULES</span>
        <span class="header-title">Basic Architectural Modules</span>
      </div>
      <img src="data:image/png;base64,{app_logo_b64}" class="header-icon" alt="Logo">
    </div>
    <div class="slide-body">
      <div class="card-main">
        <ul class="bullet-list">
          <li class="bullet-item"><span class="bullet-dot">●</span> User Authentication: Secure multiplatform OAuth login.</li>
          <li class="bullet-item"><span class="bullet-dot">●</span> Vision Scanner: Camera meal capture pipeline.</li>
          <li class="bullet-item"><span class="bullet-dot">●</span> Nutrition Engine: Calorie and macro calculator.</li>
          <li class="bullet-item"><span class="bullet-dot">●</span> Clinical Diet Recommender: Personalized meal planner.</li>
          <li class="bullet-item"><span class="bullet-dot">●</span> Interactive AI Mentor: Conversational dietary assistant.</li>
          <li class="bullet-item"><span class="bullet-dot">●</span> Meal Journal &amp; Logs: Historical tracking store.</li>
          <li class="bullet-item"><span class="bullet-dot">●</span> Health Analytics Dashboard: Visual dietary trends.</li>
          <li class="bullet-item"><span class="bullet-dot">●</span> Profile &amp; Goals: BMR biometric manager.</li>
        </ul>
      </div>
      <div class="card-summary">
        <div class="summary-title">Module Cohesion</div>
        <div class="summary-item"><span class="chk">✔</span> Loosely coupled modular design</div>
        <div class="summary-item"><span class="chk">✔</span> Single responsibility per service</div>
        <div class="summary-item"><span class="chk">✔</span> Centralized Auth &amp; User State</div>
        <div class="summary-item"><span class="chk">✔</span> Async background API dispatch</div>
        <div class="summary-item"><span class="chk">✔</span> Offline persistent caching</div>
      </div>
    </div>
  </div>

  <!-- ==================== SLIDE 9: ER DIAGRAM ==================== -->
  <div class="slide" id="slide-9">
    <div class="slide-header">
      <div class="header-left">
        <span class="header-tag">07 • DATABASE DESIGN</span>
        <span class="header-title">Entity Relationship (ER) Diagram</span>
      </div>
      <img src="data:image/png;base64,{app_logo_b64}" class="header-icon" alt="Logo">
    </div>
    <div class="slide-body">
      <div class="diagram-frame">
        <img src="data:image/png;base64,{erd_b64}" class="diagram-img" alt="ER Diagram">
      </div>
      <div class="card-summary" style="width:340px;">
        <div class="summary-title">Key Entity Relationships</div>
        <div class="summary-item"><span class="chk">●</span> User Profile stores biometrics and BMR.</div>
        <div class="summary-item"><span class="chk">●</span> Meal Record captures daily dining events.</div>
        <div class="summary-item"><span class="chk">●</span> Food Item stores authentic nutrient densities.</div>
        <div class="summary-item"><span class="chk">●</span> Nutrition Goal tracks daily target budgets.</div>
        <div class="summary-item"><span class="chk">●</span> One-to-many relationship: User to Meals.</div>
        <div class="summary-item"><span class="chk">●</span> Many-to-many mapping: Meals to Items.</div>
        <div class="summary-item"><span class="chk">●</span> Strict relational normalization for data integrity.</div>
      </div>
    </div>
  </div>

  <!-- ==================== SLIDE 10: DFD DIAGRAM LEVEL 2 ==================== -->
  <div class="slide" id="slide-10">
    <div class="slide-header">
      <div class="header-left">
        <span class="header-tag">08 • PROCESS DECOMPOSITION</span>
        <span class="header-title">Data Flow Diagram (DFD Level 2)</span>
      </div>
      <img src="data:image/png;base64,{app_logo_b64}" class="header-icon" alt="Logo">
    </div>
    <div class="slide-body">
      <div class="diagram-frame">
        <img src="data:image/png;base64,{dfd_b64}" class="diagram-img" alt="DFD Level 2">
      </div>
      <div class="card-summary" style="width:340px;">
        <div class="summary-title">Subsystem 2.0 Flow</div>
        <div class="summary-item"><span class="chk">●</span> Process 2.1: Image compression and base64.</div>
        <div class="summary-item"><span class="chk">●</span> Process 2.2: Gemini multimodal vision inference.</div>
        <div class="summary-item"><span class="chk">●</span> Process 2.3: Food classification and portions.</div>
        <div class="summary-item"><span class="chk">●</span> Process 2.4: IFCT Indian nutrient calculation.</div>
        <div class="summary-item"><span class="chk">●</span> Process 2.5: User calorie budget validation.</div>
        <div class="summary-item"><span class="chk">●</span> Data Store D1: User clinical profile.</div>
        <div class="summary-item"><span class="chk">●</span> Data Store D3: Firestore meal journal.</div>
      </div>
    </div>
  </div>

  <!-- ==================== SLIDE 11: USE CASE DIAGRAM ==================== -->
  <div class="slide" id="slide-11">
    <div class="slide-header">
      <div class="header-left">
        <span class="header-tag">09 • SYSTEM ACTORS &amp; ACTIONS</span>
        <span class="header-title">UML Use Case Diagram</span>
      </div>
      <img src="data:image/png;base64,{app_logo_b64}" class="header-icon" alt="Logo">
    </div>
    <div class="slide-body">
      <div class="diagram-frame">
        <img src="data:image/png;base64,{use_case_b64}" class="diagram-img" alt="Use Case Diagram">
      </div>
      <div class="card-summary" style="width:340px;">
        <div class="summary-title">Use Case Specifications</div>
        <div class="summary-item"><span class="chk">●</span> Primary Actor: Registered Mobile App User.</div>
        <div class="summary-item"><span class="chk">●</span> Secondary Actor: Google Gemini Cloud AI.</div>
        <div class="summary-item"><span class="chk">●</span> Core Use Case: Scan meal via camera.</div>
        <div class="summary-item"><span class="chk">●</span> Included Action: Compute calories and macros.</div>
        <div class="summary-item"><span class="chk">●</span> Core Use Case: Consult AI Diet Mentor.</div>
        <div class="summary-item"><span class="chk">●</span> Core Use Case: Log meals and track.</div>
        <div class="summary-item"><span class="chk">●</span> Extended Action: Set clinical calorie targets.</div>
      </div>
    </div>
  </div>

  <!-- ==================== SLIDE 12: SEQUENCE DIAGRAM ==================== -->
  <div class="slide" id="slide-12">
    <div class="slide-header">
      <div class="header-left">
        <span class="header-tag">10 • TEMPORAL INTERACTION FLOW</span>
        <span class="header-title">UML Sequence Diagram</span>
      </div>
      <img src="data:image/png;base64,{app_logo_b64}" class="header-icon" alt="Logo">
    </div>
    <div class="slide-body">
      <div class="diagram-frame">
        <img src="data:image/png;base64,{sequence_b64}" class="diagram-img" alt="Sequence Diagram">
      </div>
      <div class="card-summary" style="width:340px;">
        <div class="summary-title">Message Sequence</div>
        <div class="summary-item"><span class="chk">●</span> User captures food photo via camera.</div>
        <div class="summary-item"><span class="chk">●</span> Client dispatches payload to backend server.</div>
        <div class="summary-item"><span class="chk">●</span> Backend sends image to Gemini AI.</div>
        <div class="summary-item"><span class="chk">●</span> Gemini returns itemized dishes in JSON.</div>
        <div class="summary-item"><span class="chk">●</span> Nutrition Engine maps calories and macros.</div>
        <div class="summary-item"><span class="chk">●</span> Meal entry is saved in Firestore.</div>
        <div class="summary-item"><span class="chk">●</span> Real-time macro dashboard updates immediately.</div>
      </div>
    </div>
  </div>

  <!-- ==================== SLIDE 13: TEST CASES ==================== -->
  <div class="slide" id="slide-13">
    <div class="slide-header">
      <div class="header-left">
        <span class="header-tag">11 • FRONTEND QUALITY ASSURANCE</span>
        <span class="header-title">Frontend &amp; Google OAuth Test Cases</span>
      </div>
      <img src="data:image/png;base64,{app_logo_b64}" class="header-icon" alt="Logo">
    </div>
    <div class="slide-body">
      <div class="card-main" style="padding:16px;">
        <table class="test-table">
          <thead>
            <tr>
              <th style="width:18%;">Frontend Module</th>
              <th style="width:10%;">Test ID</th>
              <th style="width:36%;">Test Scenario</th>
              <th style="width:26%;">Expected Outcome</th>
              <th style="width:10%; text-align:center;">Status</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><strong>Google OAuth 2.0</strong></td>
              <td>TC-01</td>
              <td>Launch native Google Sign-In sheet via PKCE</td>
              <td>Returns auth code &amp; sets Firebase session</td>
              <td style="text-align:center;"><span class="badge-pass">PASS</span></td>
            </tr>
            <tr>
              <td><strong>Login Screen UI</strong></td>
              <td>TC-02</td>
              <td>Submit valid email &amp; password on LoginScreen</td>
              <td>Validates inputs &amp; routes to Dashboard</td>
              <td style="text-align:center;"><span class="badge-pass">PASS</span></td>
            </tr>
            <tr>
              <td><strong>Registration &amp; OTP</strong></td>
              <td>TC-03</td>
              <td>Submit registration form with new email</td>
              <td>Opens 6-digit OTP modal with 60s timer</td>
              <td style="text-align:center;"><span class="badge-pass">PASS</span></td>
            </tr>
            <tr>
              <td><strong>Onboarding Wizard</strong></td>
              <td>TC-04</td>
              <td>Complete 7-step user biometric questionnaire</td>
              <td>Saves user profile &amp; unlocks main tabs</td>
              <td style="text-align:center;"><span class="badge-pass">PASS</span></td>
            </tr>
            <tr>
              <td><strong>Bottom Navigation</strong></td>
              <td>TC-05</td>
              <td>Switch tabs (Home, Scan, Logs, Chat, Profile)</td>
              <td>Smooth active tab state without lag</td>
              <td style="text-align:center;"><span class="badge-pass">PASS</span></td>
            </tr>
            <tr>
              <td><strong>Dashboard Macro Ring</strong></td>
              <td>TC-06</td>
              <td>Render daily calorie and macro target cards</td>
              <td>Displays visual progress rings correctly</td>
              <td style="text-align:center;"><span class="badge-pass">PASS</span></td>
            </tr>
            <tr>
              <td><strong>1-Tap Demo Mode</strong></td>
              <td>TC-07</td>
              <td>Tap "Instant Clinical Demo" button on Login</td>
              <td>Bypasses form &amp; loads verified test user</td>
              <td style="text-align:center;"><span class="badge-pass">PASS</span></td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>

  <!-- ==================== SLIDE 14: DEMO OF PROJECT ==================== -->
  <div class="slide" id="slide-14">
    <div class="slide-header">
      <div class="header-left">
        <span class="header-tag">12 • LIVE DEMO</span>
        <span class="header-title">Project Demonstration &amp; Walkthrough</span>
      </div>
      <img src="data:image/png;base64,{app_logo_b64}" class="header-icon" alt="Logo">
    </div>
    <div class="slide-body">
      <div class="card-main">
        <ul class="bullet-list">
          <li class="bullet-item"><span class="bullet-dot">●</span> Live mobile application running on device.</li>
          <li class="bullet-item"><span class="bullet-dot">●</span> One-tap Google OAuth secure user onboarding.</li>
          <li class="bullet-item"><span class="bullet-dot">●</span> Instant camera meal capture and scanning.</li>
          <li class="bullet-item"><span class="bullet-dot">●</span> Real-time calorie and macronutrient breakdown.</li>
          <li class="bullet-item"><span class="bullet-dot">●</span> Interactive consultation with AI Diet Mentor.</li>
          <li class="bullet-item"><span class="bullet-dot">●</span> Automated meal journaling and history logging.</li>
          <li class="bullet-item"><span class="bullet-dot">●</span> Daily clinical calorie budget progress tracking.</li>
          <li class="bullet-item"><span class="bullet-dot">●</span> Clinical summary export for healthcare providers.</li>
        </ul>
      </div>
      <div class="card-summary">
        <div class="summary-title">Live Walkthrough</div>
        <div class="summary-item"><span class="chk">Step 1</span> 1-Tap Google Sign-In</div>
        <div class="summary-item"><span class="chk">Step 2</span> Profile &amp; BMR Target Setup</div>
        <div class="summary-item"><span class="chk">Step 3</span> Food Photo Camera Analysis</div>
        <div class="summary-item"><span class="chk">Step 4</span> Macro Journal Verification</div>
        <div class="summary-item"><span class="chk">Step 5</span> AI Mentor Chat Advice</div>
      </div>
    </div>
  </div>

</div>

<script>
  let currentSlide = 1;
  const totalSlides = 14;

  function showSlide(num) {{
    if (num < 1) num = 1;
    if (num > totalSlides) num = totalSlides;
    currentSlide = num;
    document.getElementById('counter').innerText = `Slide ${{currentSlide}} of ${{totalSlides}}`;
    const target = document.getElementById(`slide-${{currentSlide}}`);
    if (target) {{
      target.scrollIntoView({{ behavior: 'smooth', block: 'center' }});
    }}
  }}

  function prevSlide() {{
    showSlide(currentSlide - 1);
  }}

  function nextSlide() {{
    showSlide(currentSlide + 1);
  }}

  document.addEventListener('keydown', (e) => {{
    if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'PageDown') {{
      nextSlide();
    }} else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {{
      prevSlide();
    }}
  }});
</script>

</body>
</html>
"""

output_path = os.path.abspath('MealMentor_AI_Presentation.html')
with open(output_path, 'w', encoding='utf-8') as f:
    f.write(html)

print(f"Successfully generated HTML deck: {output_path}")
