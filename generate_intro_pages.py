import os
import base64
from playwright.sync_api import sync_playwright
import pypdf

# Load Logos
with open('logo_1.jpeg', 'rb') as f:
    logo1_b64 = base64.b64encode(f.read()).decode('utf-8')
with open('logo_2.jpeg', 'rb') as f:
    logo2_b64 = base64.b64encode(f.read()).decode('utf-8')

html_content = f'''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<title>MealMentor AI - Introductory Pages</title>
<style>
  @page {{
    size: A4 portrait;
    margin: 0;
  }}

  * {{
    box-sizing: border-box;
    margin: 0;
    padding: 0;
  }}

  body {{
    font-family: "Times New Roman", Times, serif;
    font-size: 12pt;
    line-height: 1.5;
    color: #000;
    background: #fff;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }}

  .page {{
    position: relative;
    width: 210mm;
    height: 297mm;
    page-break-after: always;
    break-after: page;
    padding: 38pt 42pt 38pt 42pt;
    overflow: hidden;
  }}

  /* Page Border - Double line matching reference PDF exactly */
  .page-border-outer {{
    position: absolute;
    top: 24pt;
    left: 24pt;
    right: 24pt;
    bottom: 24pt;
    border: 0.75pt solid #000;
    pointer-events: none;
  }}

  .page-border-inner {{
    position: absolute;
    top: 27pt;
    left: 27pt;
    right: 27pt;
    bottom: 27pt;
    border: 0.75pt solid #000;
    pointer-events: none;
  }}

  /* Footer Page Number */
  .page-number {{
    position: absolute;
    bottom: 30pt;
    left: 0;
    right: 0;
    text-align: center;
    font-family: Arial, Helvetica, sans-serif;
    font-size: 11pt;
    color: #000;
  }}

  /* PAGE 1: TITLE PAGE */
  .p1-header {{
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-top: 14pt;
    margin-bottom: 32pt;
  }}

  .p1-logo-left {{
    width: 76pt;
    height: 90pt;
    object-fit: contain;
  }}

  .p1-logo-right {{
    width: 82pt;
    height: 94pt;
    object-fit: contain;
  }}

  .p1-college-text {{
    text-align: center;
    flex: 1;
    padding: 0 10pt;
  }}

  .p1-svkm {{
    font-size: 14pt;
    font-weight: normal;
    line-height: 1.35;
  }}

  .p1-upg {{
    font-size: 14pt;
    font-weight: bold;
    line-height: 1.35;
    margin-top: 2pt;
  }}

  .p1-title-block {{
    text-align: center;
    margin-top: 18pt;
    margin-bottom: 36pt;
  }}

  .p1-project-title {{
    font-size: 14pt;
    font-weight: bold;
    line-height: 1.4;
    padding: 0 18pt;
  }}

  .p1-report-info {{
    text-align: center;
    margin-bottom: 38pt;
    line-height: 1.85;
  }}

  .p1-report-info .field-report {{
    font-size: 14pt;
    font-weight: normal;
  }}

  .p1-report-info .sub-text {{
    font-size: 14pt;
    font-weight: normal;
  }}

  .p1-report-info .year-text {{
    font-size: 12pt;
    font-weight: bold;
    margin-top: 5pt;
  }}

  .p1-report-info .degree-text {{
    font-size: 14pt;
    font-weight: bold;
    margin-top: 4pt;
    letter-spacing: 0.5px;
  }}

  .p1-author-block {{
    text-align: center;
    margin-bottom: 50pt;
    line-height: 1.9;
  }}

  .p1-by {{
    font-size: 12pt;
    font-weight: normal;
    margin-bottom: 3pt;
  }}

  .p1-author-row {{
    font-size: 16pt;
  }}

  .p1-label {{
    font-weight: bold;
  }}

  .p1-val {{
    font-weight: normal;
  }}

  .p1-guide-block {{
    text-align: center;
    line-height: 1.6;
  }}

  .p1-guide-intro {{
    font-size: 12pt;
    font-weight: normal;
    margin-bottom: 4pt;
  }}

  .p1-guide-name {{
    font-size: 14pt;
    font-weight: bold;
  }}

  /* FORMAL PAGES (2, 3, 4) */
  .page-title {{
    font-size: 16pt;
    font-weight: bold;
    text-align: center;
    text-transform: uppercase;
    margin-top: 15pt;
    margin-bottom: 30pt;
    letter-spacing: 1px;
  }}

  .formal-body {{
    font-size: 12pt;
    line-height: 1.72;
    text-align: justify;
  }}

  .formal-body p {{
    margin-bottom: 16pt;
    text-indent: 0;
  }}

  .sig-block {{
    margin-top: 45pt;
    font-size: 12pt;
    line-height: 1.6;
  }}

  .sig-title {{
    font-weight: bold;
  }}

  .sig-name {{
    font-weight: normal;
    margin-top: 2pt;
  }}

  .sig-date {{
    margin-top: 55pt;
    font-weight: bold;
  }}

  /* TABLE OF CONTENTS (PAGES 5 & 6) */
  .toc-title {{
    font-size: 13pt;
    font-weight: bold;
    text-align: center;
    text-transform: uppercase;
    margin-top: 10pt;
    margin-bottom: 16pt;
  }}

  table.toc-grid {{
    width: 100%;
    border-collapse: collapse;
    font-size: 9.5pt;
    line-height: 1.35;
  }}

  table.toc-grid th, table.toc-grid td {{
    border: 1px solid #000;
    padding: 3.5pt 6pt;
  }}

  table.toc-grid th {{
    font-size: 10pt;
    font-weight: bold;
    text-align: center;
  }}

  table.toc-grid td.col-sr {{
    width: 10%;
    text-align: center;
    vertical-align: middle;
  }}

  table.toc-grid td.col-content {{
    width: 75%;
    text-align: left;
    vertical-align: middle;
  }}

  table.toc-grid td.col-page {{
    width: 15%;
    text-align: center;
    vertical-align: middle;
  }}

  table.toc-grid tr.chapter-row td {{
    font-weight: bold;
    background-color: #fafafa;
    padding-top: 4.5pt;
    padding-bottom: 4.5pt;
  }}

  /* LOG BOOK (PAGES 7, 8, 9, 10) */
  .log-title {{
    font-size: 15pt;
    font-weight: bold;
    text-align: center;
    margin-top: 8pt;
    margin-bottom: 3pt;
  }}

  .log-subtitle {{
    font-size: 12pt;
    text-align: center;
    margin-bottom: 3pt;
  }}

  .log-project-title {{
    font-size: 12pt;
    text-align: center;
    margin-bottom: 14pt;
  }}

  .log-section-header {{
    font-size: 12pt;
    font-weight: bold;
    margin-bottom: 8pt;
    text-align: left;
  }}

  table.log-grid {{
    width: 100%;
    border-collapse: collapse;
    font-size: 11pt;
    line-height: 1.35;
  }}

  table.log-grid th, table.log-grid td {{
    border: 1px solid #000;
    padding: 4.5pt 7pt;
    vertical-align: top;
  }}

  table.log-grid th {{
    font-size: 12pt;
    font-weight: bold;
    text-align: left;
  }}

  table.log-grid td.col-date {{
    width: 18%;
    font-size: 11.5pt;
    white-space: nowrap;
  }}

  table.log-grid td.col-hours {{
    width: 15%;
    font-size: 11.5pt;
    white-space: nowrap;
  }}

  table.log-grid td.col-act {{
    width: 67%;
    text-align: justify;
    font-size: 11pt;
  }}

  table.log-grid tr.total-row td {{
    font-weight: bold;
    font-size: 12pt;
    padding: 6pt 7pt;
  }}

  table.student-guide-grid {{
    width: 100%;
    border-collapse: collapse;
    margin-top: 30pt;
    font-size: 11.5pt;
  }}

  table.student-guide-grid th, table.student-guide-grid td {{
    border: 1px solid #000;
    padding: 6pt 8pt;
    text-align: left;
  }}

  table.student-guide-grid th {{
    font-weight: bold;
    font-size: 12pt;
  }}

  .p10-sig-container {{
    display: flex;
    justify-content: space-between;
    margin-top: 85pt;
    padding: 0 10pt;
    font-size: 12pt;
    line-height: 1.7;
  }}

  .p10-sig-left {{
    text-align: left;
  }}

  .p10-sig-right {{
    text-align: right;
    margin-right: 40pt;
  }}

</style>
</head>
<body>

<!-- ==================== PAGE 1: TITLE PAGE ==================== -->
<div class="page">
  <div class="page-border-outer"></div>
  <div class="page-border-inner"></div>

  <div class="p1-header">
    <img src="data:image/jpeg;base64,{logo1_b64}" class="p1-logo-left" alt="SVKM Logo">
    <div class="p1-college-text">
      <div class="p1-svkm">Shri Vile Parle Kelavani Mandal’s</div>
      <div class="p1-upg">Usha Pravin Gandhi College of Arts, Science &amp; Commerce</div>
    </div>
    <img src="data:image/jpeg;base64,{logo2_b64}" class="p1-logo-right" alt="UPG Logo">
  </div>

  <div class="p1-title-block">
    <div class="p1-project-title">“MealMentor AI: Personalized Nutrition Analysis and Diet Recommendation Mobile Application”</div>
  </div>

  <div class="p1-report-info">
    <div class="p1-field-report">A Field Project Report</div>
    <div class="sub-text">Submitted in Partial Fulfillment</div>
    <div class="sub-text">For Assessment in</div>
    <div class="year-text">Third Year</div>
    <div class="degree-text">BACHELOR OF SCIENCE (INFORMATION TECHNOLOGY)</div>
  </div>

  <div class="p1-author-block">
    <div class="p1-by">By</div>
    <div class="p1-author-row"><span class="p1-label">NAME: </span><span class="p1-val">Irfan Pathan</span></div>
    <div class="p1-author-row"><span class="p1-label">SAP no: </span><span class="p1-val">53013240006</span></div>
  </div>

  <div class="p1-guide-block">
    <div class="p1-guide-intro">Under the esteemed guidance of</div>
    <div class="p1-guide-name">Dr. Prashant Chaudhary</div>
  </div>

  <div class="page-number">i</div>
</div>

<!-- ==================== PAGE 2: CERTIFICATE ==================== -->
<div class="page">
  <div class="page-border-outer"></div>
  <div class="page-border-inner"></div>

  <div class="page-title">CERTIFICATE</div>

  <div class="formal-body">
    <p>This is to certify that <strong>Mr. Irfan Pathan</strong> has worked and completed the Field Project Work in B.Sc. IT under the Department of Information Technology in the subject of “Field Project” with the project title “<strong>MealMentor AI: Personalized Nutrition Analysis and Diet Recommendation Mobile Application</strong>” under the supervision of <strong>Dr. Prashant Chaudhary</strong>. The work has been completed as an academic investigation and demonstrates the practical application of computer vision for automated food recognition, nutritional analysis, and conversational AI-driven personalized dietary recommendations.</p>

    <p>We further certify that the work has been carried out under the guidance of the project guide and that the project has been prepared for academic assessment.</p>

    <p>It is his own work and facts reported by his personal findings and investigations.</p>
  </div>

  <div class="sig-block">
    <div class="sig-title">Name and Signature of Guiding Teacher</div>
    <div class="sig-name">Dr. Prashant Chaudhary</div>

    <div class="sig-date">Date of submission:</div>
  </div>

  <div class="page-number">ii</div>
</div>

<!-- ==================== PAGE 3: DECLARATION ==================== -->
<div class="page">
  <div class="page-border-outer"></div>
  <div class="page-border-inner"></div>

  <div class="page-title">DECLARATION</div>

  <div class="formal-body">
    <p>I, the undersigned, Mr. Irfan Pathan, hereby declare that the work embodied in this project titled “MealMentor AI: Personalized Nutrition Analysis and Diet Recommendation Mobile Application” represents my own contribution to the project work carried out under the guidance of Dr. Prashant Chaudhary.</p>

    <p>I have worked on this project as Frontend &amp; Mobile Developer for MealMentor AI. This project has not been previously submitted to any other university or institution for the award of any degree or diploma.</p>

    <p>Wherever reference has been made to the previous work of others, it has been clearly indicated and appropriately included in the bibliography.</p>

    <p>I further declare that all the information presented in this document has been obtained and presented in accordance with academic rules and ethical standards.</p>
  </div>

  <div class="sig-block" style="margin-top: 42pt;">
    <div class="sig-title">Name and Signature of the learner</div>
    <div class="sig-title" style="margin-top: 14pt;">Irfan Pathan</div>
  </div>

  <div class="page-number">iii</div>
</div>

<!-- ==================== PAGE 4: ACKNOWLEDGEMENT ==================== -->
<div class="page">
  <div class="page-border-outer"></div>
  <div class="page-border-inner"></div>

  <div class="page-title">ACKNOWLEDGEMENT</div>

  <div class="formal-body">
    <p>To list who all have helped me is difficult because they are so numerous and the depth is so enormous.</p>

    <p>We would like to acknowledge the following as being idealistic channels and fresh dimensions in the completion of this project.</p>

    <p>We take this opportunity to thank SVKM's Usha Pravin Gandhi College of Arts, Science and Commerce for giving us chance to do this project.</p>

    <p>We would like to thank Principal, for providing the necessary facilities required for completion of this project.</p>

    <p>We take this opportunity to thank the Head of the Department, for her moral support and guidance.</p>

    <p>We would also like to express our sincere gratitude towards our project guide Dr. Prashant Chaudhary whose guidance and care made the project successful.</p>

    <p>We would like to thank College Library, for having provided various reference books and magazines related to our project.</p>

    <p>Lastly, we would like to thank each and every person who directly or indirectly helped us in the completion of the project especially our Parents and Peers who supported us throughout our project.</p>
  </div>

  <div class="page-number">iv</div>
</div>

<!-- ==================== PAGE 5: TABLE OF CONTENTS (Part 1) ==================== -->
<div class="page">
  <div class="page-border-outer"></div>
  <div class="page-border-inner"></div>

  <div class="toc-title">TABLE OF CONTENTS</div>

  <table class="toc-grid">
    <thead>
      <tr>
        <th style="width: 10%;">Sr. No.</th>
        <th style="width: 75%;">CONTENTS</th>
        <th style="width: 15%;">Page No.</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td class="col-sr"></td>
        <td class="col-content">Title</td>
        <td class="col-page">i</td>
      </tr>
      <tr>
        <td class="col-sr"></td>
        <td class="col-content">Certification Page</td>
        <td class="col-page">ii</td>
      </tr>
      <tr>
        <td class="col-sr"></td>
        <td class="col-content">Declaration Page</td>
        <td class="col-page">iii</td>
      </tr>
      <tr>
        <td class="col-sr"></td>
        <td class="col-content">Acknowledgment</td>
        <td class="col-page">iv</td>
      </tr>
      <tr>
        <td class="col-sr"></td>
        <td class="col-content">Log Book</td>
        <td class="col-page">vii</td>
      </tr>
      <tr class="chapter-row">
        <td colspan="3" style="text-align: left; padding-left: 10pt;">CHAPTER 1: INTRODUCTION</td>
      </tr>
      <tr>
        <td class="col-sr">1</td>
        <td class="col-content">1.1 Background</td>
        <td class="col-page">1</td>
      </tr>
      <tr>
        <td class="col-sr">2</td>
        <td class="col-content">1.2 Objectives</td>
        <td class="col-page">1</td>
      </tr>
      <tr>
        <td class="col-sr">3</td>
        <td class="col-content">1.3 Purpose, Scope, and Applicability</td>
        <td class="col-page">2</td>
      </tr>
      <tr>
        <td class="col-sr">4</td>
        <td class="col-content">1.3.1 Purpose</td>
        <td class="col-page">2</td>
      </tr>
      <tr>
        <td class="col-sr">5</td>
        <td class="col-content">1.3.2 Scope</td>
        <td class="col-page">2</td>
      </tr>
      <tr>
        <td class="col-sr">6</td>
        <td class="col-content">1.3.3 Applicability</td>
        <td class="col-page">2</td>
      </tr>
      <tr>
        <td class="col-sr">7</td>
        <td class="col-content">1.4 Achievements</td>
        <td class="col-page">2</td>
      </tr>
      <tr>
        <td class="col-sr">8</td>
        <td class="col-content">1.5 Organization of Report</td>
        <td class="col-page">2</td>
      </tr>
      <tr class="chapter-row">
        <td colspan="3" style="text-align: left; padding-left: 10pt;">CHAPTER 2: SURVEY OF TECHNOLOGIES</td>
      </tr>
      <tr>
        <td class="col-sr">9</td>
        <td class="col-content">2.1 Introduction</td>
        <td class="col-page">3</td>
      </tr>
      <tr>
        <td class="col-sr">10</td>
        <td class="col-content">2.2 Frontend Technologies</td>
        <td class="col-page">3</td>
      </tr>
      <tr>
        <td class="col-sr">11</td>
        <td class="col-content">2.3 Backend Technologies</td>
        <td class="col-page">3</td>
      </tr>
      <tr>
        <td class="col-sr">12</td>
        <td class="col-content">2.4 Development Tools</td>
        <td class="col-page">4</td>
      </tr>
      <tr>
        <td class="col-sr">13</td>
        <td class="col-content">2.5 Build and Deployment</td>
        <td class="col-page">4</td>
      </tr>
      <tr>
        <td class="col-sr">14</td>
        <td class="col-content">2.6 Summary</td>
        <td class="col-page">5</td>
      </tr>
      <tr>
        <td class="col-sr">15</td>
        <td class="col-content">2.7 Technology Stack Summary</td>
        <td class="col-page">5</td>
      </tr>
      <tr class="chapter-row">
        <td colspan="3" style="text-align: left; padding-left: 10pt;">CHAPTER 3: REQUIREMENTS AND ANALYSIS</td>
      </tr>
    </tbody>
  </table>

  <div class="page-number">v</div>
</div>

<!-- ==================== PAGE 6: TABLE OF CONTENTS (Part 2) ==================== -->
<div class="page">
  <div class="page-border-outer"></div>
  <div class="page-border-inner"></div>

  <div style="height: 12pt;"></div>

  <table class="toc-grid">
    <thead>
      <tr>
        <th style="width: 10%;">Sr. No.</th>
        <th style="width: 75%;">CONTENTS</th>
        <th style="width: 15%;">Page No.</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td class="col-sr">16</td>
        <td class="col-content">3.1 Problem Definition</td>
        <td class="col-page">6</td>
      </tr>
      <tr>
        <td class="col-sr">17</td>
        <td class="col-content">3.2 Requirements Specification</td>
        <td class="col-page">7</td>
      </tr>
      <tr>
        <td class="col-sr">18</td>
        <td class="col-content">3.3 Planning and Scheduling</td>
        <td class="col-page">12</td>
      </tr>
      <tr>
        <td class="col-sr">19</td>
        <td class="col-content">3.4 Software and Hardware Requirements</td>
        <td class="col-page">13</td>
      </tr>
      <tr>
        <td class="col-sr">20</td>
        <td class="col-content">3.5 Preliminary Product Description</td>
        <td class="col-page">14</td>
      </tr>
      <tr>
        <td class="col-sr">21</td>
        <td class="col-content">3.6 Conceptual Models</td>
        <td class="col-page">15</td>
      </tr>
      <tr class="chapter-row">
        <td colspan="3" style="text-align: left; padding-left: 10pt;">CHAPTER 4: SYSTEM DESIGN</td>
      </tr>
      <tr>
        <td class="col-sr">22</td>
        <td class="col-content">4.1 Data Design</td>
        <td class="col-page">17</td>
      </tr>
      <tr>
        <td class="col-sr">23</td>
        <td class="col-content">4.1.1 Schema Design (ERD)</td>
        <td class="col-page">17</td>
      </tr>
      <tr>
        <td class="col-sr">24</td>
        <td class="col-content">4.2 Data Integrity and Constraints (File Design)</td>
        <td class="col-page">18</td>
      </tr>
      <tr>
        <td class="col-sr">25</td>
        <td class="col-content">4.3 User Interface Design</td>
        <td class="col-page">19</td>
      </tr>
      <tr>
        <td class="col-sr">26</td>
        <td class="col-content">4.3.1 Use Case Diagram</td>
        <td class="col-page">20</td>
      </tr>
      <tr>
        <td class="col-sr">27</td>
        <td class="col-content">4.3.2 Activity Diagram</td>
        <td class="col-page">20/21</td>
      </tr>
      <tr>
        <td class="col-sr">28</td>
        <td class="col-content">4.3.3 Sequence Diagram</td>
        <td class="col-page">21</td>
      </tr>
      <tr>
        <td class="col-sr">29</td>
        <td class="col-content">4.4 Algorithm Diagram (if ML Used)</td>
        <td class="col-page">22</td>
      </tr>
      <tr>
        <td class="col-sr">30</td>
        <td class="col-content">4.5 Security Issues</td>
        <td class="col-page">22/23</td>
      </tr>
      <tr>
        <td class="col-sr">31</td>
        <td class="col-content">4.6 Test Cases</td>
        <td class="col-page">24</td>
      </tr>
      <tr>
        <td class="col-sr">32</td>
        <td class="col-content">4.7 Limitation</td>
        <td class="col-page">28</td>
      </tr>
      <tr>
        <td class="col-sr">33</td>
        <td class="col-content">4.8 Future Scope</td>
        <td class="col-page">29</td>
      </tr>
    </tbody>
  </table>

  <div class="page-number">vi</div>
</div>

<!-- ==================== PAGE 7: LOG BOOK (Guide Sessions) ==================== -->
<div class="page">
  <div class="page-border-outer"></div>
  <div class="page-border-inner"></div>

  <div class="log-title">LOG BOOK</div>
  <div class="log-subtitle">Field Project - 90 hours</div>
  <div class="log-project-title">Project Title: MealMentor AI: Personalized Nutrition Analysis and Diet Recommendation Mobile Application</div>

  <div class="log-section-header">GUIDE SESSIONS – 30 HOURS</div>

  <table class="log-grid">
    <thead>
      <tr>
        <th style="width: 18%;">Date</th>
        <th style="width: 15%;">Hours</th>
        <th style="width: 67%;">Activity</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td class="col-date">12/06/2026</td>
        <td class="col-hours">3 hours</td>
        <td class="col-act">Project orientation, MealMentor AI mobile application scope, problem definition, objectives, and discussion of Git version control workflow.</td>
      </tr>
      <tr>
        <td class="col-date">13/06/2026</td>
        <td class="col-hours">3 hours</td>
        <td class="col-act">Discussion of mobile health application requirements, user persona definition, dietary constraints, and nutritional tracking workflow.</td>
      </tr>
      <tr>
        <td class="col-date">19/06/2026</td>
        <td class="col-hours">3 hours</td>
        <td class="col-act">Survey and selection of mobile frontend technologies (React Native Expo, React Navigation, Vector Icons) and UI component architecture.</td>
      </tr>
      <tr>
        <td class="col-date">20/06/2026</td>
        <td class="col-hours">3 hours</td>
        <td class="col-act">Discussion and guidance on Azure Cloud infrastructure setup, Azure OpenAI Service provisioning, and API credential management.</td>
      </tr>
      <tr>
        <td class="col-date">26/06/2026</td>
        <td class="col-hours">3 hours</td>
        <td class="col-act">Review of mobile UI/UX design wireframes, design system tokens (color schemes, typography, spacing), and user flow diagrams.</td>
      </tr>
      <tr>
        <td class="col-date">27/06/2026</td>
        <td class="col-hours">3 hours</td>
        <td class="col-act">Review of user authentication interface architecture (Login, Register, OTP verification) and form validation standards.</td>
      </tr>
      <tr>
        <td class="col-date">03/07/2026</td>
        <td class="col-hours">3 hours</td>
        <td class="col-act">Discussion of multi-step user onboarding flow for gathering health biometrics, dietary goals, food allergies, and activity levels.</td>
      </tr>
      <tr>
        <td class="col-date">04/07/2026</td>
        <td class="col-hours">3 hours</td>
        <td class="col-act">Review of main Dashboard UI, custom circular calorie progress indicators, macronutrient distribution cards, and layout responsiveness.</td>
      </tr>
      <tr>
        <td class="col-date">10/07/2026</td>
        <td class="col-hours">3 hours</td>
        <td class="col-act">Guidance on mobile camera hardware integration (Expo Camera / ImagePicker) for meal photography and conversational AI chat interface design.</td>
      </tr>
      <tr>
        <td class="col-date">11/07/2026</td>
        <td class="col-hours">3 hours</td>
        <td class="col-act">Review of historical meal logs UI, biomarker reports screen, frontend state management, and guidance on cross-platform mobile testing.</td>
      </tr>
    </tbody>
  </table>

  <div class="page-number">vii</div>
</div>

<!-- ==================== PAGE 8: LOG BOOK (Guide Summary & Student Info) ==================== -->
<div class="page">
  <div class="page-border-outer"></div>
  <div class="page-border-inner"></div>

  <table class="log-grid" style="margin-top: 15pt;">
    <tbody>
      <tr class="total-row">
        <td style="width: 18%;">Total</td>
        <td style="width: 15%;">30 hours</td>
        <td style="width: 67%;">Guide-supervised project work</td>
      </tr>
    </tbody>
  </table>

  <table class="student-guide-grid">
    <thead>
      <tr>
        <th style="width: 30%;">Name</th>
        <th style="width: 22%;">Class &amp; Division</th>
        <th style="width: 18%;">SAP</th>
        <th style="width: 30%;">Project Guide</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td>Irfan Pathan</td>
        <td>TY Bsc.I.T. A</td>
        <td>53013240006</td>
        <td>Dr. Prashant Chaudhary</td>
      </tr>
    </tbody>
  </table>

  <div class="page-number">viii</div>
</div>

<!-- ==================== PAGE 9: LOG BOOK (Work Sessions 1 to 15) ==================== -->
<div class="page">
  <div class="page-border-outer"></div>
  <div class="page-border-inner"></div>

  <div class="log-title" style="margin-bottom: 12pt;">WORK – 60 HOURS</div>

  <table class="log-grid" style="font-size: 9.8pt; line-height: 1.25;">
    <thead>
      <tr>
        <th style="width: 18%; font-size: 11pt;">Date</th>
        <th style="width: 15%; font-size: 11pt;">Hours</th>
        <th style="width: 67%; font-size: 11pt;">Activity</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td class="col-date">12/06/2026</td>
        <td class="col-hours">3 hours</td>
        <td class="col-act">Researched mobile dietetics application landscape, analyzed user friction points in manual food logging, and established project requirements.</td>
      </tr>
      <tr>
        <td class="col-date">13/06/2026</td>
        <td class="col-hours">3 hours</td>
        <td class="col-act">Initialized Git repository with README, .gitignore for React Native/Node, configured main/dev branch protection, and established commit conventions.</td>
      </tr>
      <tr>
        <td class="col-date">15/06/2026</td>
        <td class="col-hours">3 hours</td>
        <td class="col-act">Set up Azure student subscription account, created MealMentor-AI resource group, and configured budget alerts to manage cloud credits.</td>
      </tr>
      <tr>
        <td class="col-date">17/06/2026</td>
        <td class="col-hours">3 hours</td>
        <td class="col-act">Provisioned Azure OpenAI Service resource in East US region, deployed GPT-4o model instance, and secured API keys and endpoint credentials.</td>
      </tr>
      <tr>
        <td class="col-date">19/06/2026</td>
        <td class="col-hours">3 hours</td>
        <td class="col-act">Initialized React Native Expo mobile application project, configured package.json dependencies, and set up project folder structure.</td>
      </tr>
      <tr>
        <td class="col-date">20/06/2026</td>
        <td class="col-hours">3 hours</td>
        <td class="col-act">Designed core design system and theme tokens (colors.js, typography, spacing) supporting cohesive light and dark visual aesthetics.</td>
      </tr>
      <tr>
        <td class="col-date">22/06/2026</td>
        <td class="col-hours">3 hours</td>
        <td class="col-act">Configured React Navigation library, setting up root AppNavigator with AuthStack and main bottom TabNavigator structure.</td>
      </tr>
      <tr>
        <td class="col-date">24/06/2026</td>
        <td class="col-hours">3 hours</td>
        <td class="col-act">Built responsive TopAppBar and Header navigation components with user avatar, title display, and custom action buttons.</td>
      </tr>
      <tr>
        <td class="col-date">26/06/2026</td>
        <td class="col-hours">3 hours</td>
        <td class="col-act">Developed Authentication screens: LoginScreen with email/password input fields, error handling states, and navigation links.</td>
      </tr>
      <tr>
        <td class="col-date">27/06/2026</td>
        <td class="col-hours">3 hours</td>
        <td class="col-act">Developed RegisterScreen and VerifyOtpScreen with responsive input styling, OTP code verification blocks, and input validation.</td>
      </tr>
      <tr>
        <td class="col-date">29/06/2026</td>
        <td class="col-hours">3 hours</td>
        <td class="col-act">Engineered multi-step OnboardingScreen wizard capturing user biometrics (height, weight, age, activity level, and dietary preferences).</td>
      </tr>
      <tr>
        <td class="col-date">01/07/2026</td>
        <td class="col-hours">3 hours</td>
        <td class="col-act">Added allergy selection chips and health goal selectors (weight loss, muscle gain, maintenance) within the onboarding flow.</td>
      </tr>
      <tr>
        <td class="col-date">03/07/2026</td>
        <td class="col-hours">3 hours</td>
        <td class="col-act">Developed custom CircularProgress component for visualizing daily calorie target vs consumed calories with animated SVG arcs.</td>
      </tr>
      <tr>
        <td class="col-date">04/07/2026</td>
        <td class="col-hours">3 hours</td>
        <td class="col-act">Constructed main DashboardScreen layout integrating daily calorie summary card, macronutrient progress bars (Protein, Carbs, Fats), and quick action buttons.</td>
      </tr>
      <tr>
        <td class="col-date">06/07/2026</td>
        <td class="col-hours">3 hours</td>
        <td class="col-act">Integrated Expo Camera and ImagePicker modules on FoodScanScreen for capturing dish photographs with flash/camera toggle controls.</td>
      </tr>
    </tbody>
  </table>

  <div class="page-number">ix</div>
</div>

<!-- ==================== PAGE 10: LOG BOOK (Work Sessions 16 to 20, Total, Signatures) ==================== -->
<div class="page">
  <div class="page-border-outer"></div>
  <div class="page-border-inner"></div>

  <div style="height: 12pt;"></div>

  <table class="log-grid" style="font-size: 10.5pt; line-height: 1.35;">
    <thead>
      <tr>
        <th style="width: 18%; font-size: 11pt;">Date</th>
        <th style="width: 15%; font-size: 11pt;">Hours</th>
        <th style="width: 67%; font-size: 11pt;">Activity</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td class="col-date">08/07/2026</td>
        <td class="col-hours">3 hours</td>
        <td class="col-act">Created meal photo preview modal, crop guide overlay, and simulated nutritional breakdown confirmation card.</td>
      </tr>
      <tr>
        <td class="col-date">10/07/2026</td>
        <td class="col-hours">3 hours</td>
        <td class="col-act">Developed AiChatScreen conversational interface with auto-scrolling message list, input box, and quick-prompt suggestion chips for dietary guidance.</td>
      </tr>
      <tr>
        <td class="col-date">11/07/2026</td>
        <td class="col-hours">3 hours</td>
        <td class="col-act">Built MealCard and HealthMarkerRow components for displaying logged breakfast, lunch, and dinner entries with macro metrics.</td>
      </tr>
      <tr>
        <td class="col-date">13/07/2026</td>
        <td class="col-hours">3 hours</td>
        <td class="col-act">Constructed MealHistoryScreen and ReportsScreen for viewing past nutrition logs and biomarker report cards.</td>
      </tr>
      <tr>
        <td class="col-date">15/07/2026</td>
        <td class="col-hours">3 hours</td>
        <td class="col-act">Configured frontend environment variables (.env) connecting Azure OpenAI endpoints, tested UI responsiveness across devices, and finalized Git commit history.</td>
      </tr>
      <tr class="total-row">
        <td>Total</td>
        <td>60 hours</td>
        <td>Work</td>
      </tr>
    </tbody>
  </table>

  <div class="p10-sig-container">
    <div class="p10-sig-left">
      <strong>Name &amp; Signature of Students</strong><br><br>
      <strong>Irfan Pathan</strong>
    </div>
    <div class="p10-sig-right">
      <strong>Signature</strong>
    </div>
  </div>

  <div class="page-number">x</div>
</div>

</body>
</html>
'''

with open('MealMentor_AI_Intro_Pages.html', 'w', encoding='utf-8') as f:
    f.write(html_content)

print('Generated MealMentor_AI_Intro_Pages.html')

# Render to PDF using Playwright
with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page()
    html_abs_path = os.path.abspath('MealMentor_AI_Intro_Pages.html')
    page.goto(f'file:///{html_abs_path}')
    page.pdf(
        path='MealMentor_AI_Intro_Pages.pdf',
        format='A4',
        print_background=True,
        margin={'top': '0', 'right': '0', 'bottom': '0', 'left': '0'}
    )
    browser.close()

print('Successfully rendered MealMentor_AI_Intro_Pages.pdf')

# Build combined full journal with Intro Pages + Chapters 1-4
merger = pypdf.PdfWriter()
for f in ['MealMentor_AI_Intro_Pages.pdf', 'MealMentor_AI_Chapter_1.pdf', 'MealMentor_AI_Chapter_2.pdf', 'MealMentor_AI_Chapter_3.pdf', 'MealMentor_AI_Chapter_4.pdf']:
    if os.path.exists(f):
        merger.append(f)
merger.write('MealMentor_AI_Journal_Complete.pdf')
merger.close()

reader = pypdf.PdfReader('MealMentor_AI_Journal_Complete.pdf')
print(f'Successfully built MealMentor_AI_Journal_Complete.pdf with {len(reader.pages)} pages total!')
