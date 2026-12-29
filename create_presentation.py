import os
import pptx
from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN
from pptx.enum.shapes import MSO_SHAPE

def create_deck():
    prs = Presentation()
    # 16:9 Widescreen dimensions
    prs.slide_width = Inches(13.333)
    prs.slide_height = Inches(7.5)
    blank_layout = prs.slide_layouts[6]

    # Brand Colors
    PRIMARY = RGBColor(13, 148, 136)       # Teal #0D9488
    DARK_NAVY = RGBColor(15, 23, 42)       # Slate 900 #0F172A
    CARD_BG = RGBColor(248, 250, 252)      # Slate 50
    TEXT_DARK = RGBColor(30, 41, 59)       # Slate 800
    TEXT_MUTED = RGBColor(100, 116, 139)   # Slate 500
    WHITE = RGBColor(255, 255, 255)
    ACCENT_BLUE = RGBColor(37, 99, 235)    # Blue 600
    BORDER_COLOR = RGBColor(226, 232, 240) # Slate 200

    def add_header(slide, title_text, category_text="MEALMENTOR AI • TYBSCIT SEM V"):
        # Top banner background
        top_bar = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(0), Inches(0), Inches(13.333), Inches(1.15))
        top_bar.fill.solid()
        top_bar.fill.fore_color.rgb = DARK_NAVY
        top_bar.line.fill.background()

        # Accent line under header
        line = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(0), Inches(1.15), Inches(13.333), Inches(0.06))
        line.fill.solid()
        line.fill.fore_color.rgb = PRIMARY
        line.line.fill.background()

        # Category / Subtitle
        cat_box = slide.shapes.add_textbox(Inches(0.8), Inches(0.12), Inches(10), Inches(0.3))
        tf_cat = cat_box.text_frame
        tf_cat.word_wrap = True
        p_cat = tf_cat.paragraphs[0]
        p_cat.text = category_text.upper()
        p_cat.font.size = Pt(9.5)
        p_cat.font.bold = True
        p_cat.font.color.rgb = PRIMARY

        # Main Title
        title_box = slide.shapes.add_textbox(Inches(0.8), Inches(0.38), Inches(10.5), Inches(0.65))
        tf = title_box.text_frame
        tf.word_wrap = True
        p = tf.paragraphs[0]
        p.text = title_text
        p.font.size = Pt(22)
        p.font.bold = True
        p.font.color.rgb = WHITE

        # Mini project logo in header top-right
        if os.path.exists("Minimal Teal Leaf Bowl Icon.png"):
            slide.shapes.add_picture("Minimal Teal Leaf Bowl Icon.png", Inches(12.1), Inches(0.18), height=Inches(0.8))

    # =========================================================================
    # SLIDE 1: TITLE SLIDE
    # =========================================================================
    s1 = prs.slides.add_slide(blank_layout)

    # Background
    bg1 = s1.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(0), Inches(0), Inches(13.333), Inches(7.5))
    bg1.fill.solid()
    bg1.fill.fore_color.rgb = RGBColor(250, 250, 250)
    bg1.line.fill.background()

    # Header Card with College Logos
    card1 = s1.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(0.8), Inches(0.5), Inches(11.733), Inches(6.5))
    card1.fill.solid()
    card1.fill.fore_color.rgb = WHITE
    card1.line.color.rgb = BORDER_COLOR
    card1.line.width = Pt(1.5)

    # SVKM Logo (Left) and UPG Logo (Right)
    if os.path.exists('logo_1.jpeg'):
        s1.shapes.add_picture('logo_1.jpeg', Inches(1.3), Inches(0.8), height=Inches(1.2))
    if os.path.exists('logo_2.jpeg'):
        s1.shapes.add_picture('logo_2.jpeg', Inches(10.7), Inches(0.8), height=Inches(1.2))

    # College Name
    col_box = s1.shapes.add_textbox(Inches(2.6), Inches(0.8), Inches(8.0), Inches(1.2))
    tf_col = col_box.text_frame
    tf_col.word_wrap = True
    p0 = tf_col.paragraphs[0]
    p0.text = "Shri Vile Parle Kelavani Mandal’s"
    p0.alignment = PP_ALIGN.CENTER
    p0.font.size = Pt(13)
    p0.font.color.rgb = TEXT_MUTED

    p1 = tf_col.add_paragraph()
    p1.text = "Usha Pravin Gandhi College of Arts, Science & Commerce"
    p1.alignment = PP_ALIGN.CENTER
    p1.font.size = Pt(15.5)
    p1.font.bold = True
    p1.font.color.rgb = DARK_NAVY

    p2 = tf_col.add_paragraph()
    p2.text = "Department of Information Technology • Mumbai"
    p2.alignment = PP_ALIGN.CENTER
    p2.font.size = Pt(11)
    p2.font.color.rgb = PRIMARY

    # Divider
    div = s1.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(1.5), Inches(2.2), Inches(10.333), Inches(0.04))
    div.fill.solid()
    div.fill.fore_color.rgb = PRIMARY
    div.line.fill.background()

    # Project Title
    proj_box = s1.shapes.add_textbox(Inches(1.2), Inches(2.35), Inches(10.9), Inches(1.4))
    tf_proj = proj_box.text_frame
    tf_proj.word_wrap = True
    pp_t = tf_proj.paragraphs[0]
    pp_t.text = "MealMentor AI"
    pp_t.alignment = PP_ALIGN.CENTER
    pp_t.font.size = Pt(32)
    pp_t.font.bold = True
    pp_t.font.color.rgb = DARK_NAVY

    pp_sub = tf_proj.add_paragraph()
    pp_sub.text = "Personalized Nutrition Analysis and Diet Recommendation Mobile Application"
    pp_sub.alignment = PP_ALIGN.CENTER
    pp_sub.font.size = Pt(15)
    pp_sub.font.bold = True
    pp_sub.font.color.rgb = PRIMARY

    # Details Grid (Left: Student Info, Right: Guide & Academic Info)
    d_left = s1.shapes.add_textbox(Inches(1.8), Inches(4.0), Inches(4.5), Inches(2.6))
    tf_dl = d_left.text_frame
    tf_dl.word_wrap = True

    p = tf_dl.paragraphs[0]
    p.text = "STUDENT DETAILS"
    p.font.size = Pt(12)
    p.font.bold = True
    p.font.color.rgb = PRIMARY

    items_left = [
        ("Student Name:", "Irfan Pathan"),
        ("SAP ID:", "53013240006"),
        ("Course:", "B.Sc. (Information Technology)"),
        ("Class & Sem:", "TYBSCIT • Semester V"),
    ]
    for lbl, val in items_left:
        p = tf_dl.add_paragraph()
        p.text = f"{lbl}  {val}"
        p.font.size = Pt(12.5)
        p.font.color.rgb = TEXT_DARK
        p.space_after = Pt(4)

    d_right = s1.shapes.add_textbox(Inches(7.2), Inches(4.0), Inches(4.8), Inches(2.6))
    tf_dr = d_right.text_frame
    tf_dr.word_wrap = True

    p = tf_dr.paragraphs[0]
    p.text = "GUIDE & ACADEMIC SESSION"
    p.font.size = Pt(12)
    p.font.bold = True
    p.font.color.rgb = PRIMARY

    items_right = [
        ("Project Guide:", "Dr. Prashant Chaudhary"),
        ("Designation:", "Assistant Professor / IT Guide"),
        ("Institution:", "UPG College of Arts, Sci & Comm"),
        ("Academic Year:", "2024 – 2025"),
    ]
    for lbl, val in items_right:
        p = tf_dr.add_paragraph()
        p.text = f"{lbl}  {val}"
        p.font.size = Pt(12.5)
        p.font.color.rgb = TEXT_DARK
        p.space_after = Pt(4)

    # =========================================================================
    # SLIDE 2: INDEX
    # =========================================================================
    s2 = prs.slides.add_slide(blank_layout)
    add_header(s2, "Table of Contents (Index)", "PROJECT AGENDA")

    # 2-column index container
    col1_items = [
        ("01", "Introduction & Background"),
        ("02", "Problem Statement"),
        ("03", "Survey of Technology Used"),
        ("04", "System Requirements (Functional)"),
        ("05", "Project Gantt Chart Timeline"),
        ("06", "Basic Architectural Modules"),
    ]
    col2_items = [
        ("07", "Entity Relationship (ER) Diagram"),
        ("08", "Data Flow Diagram (Level 2)"),
        ("09", "UML Use Case Diagram"),
        ("10", "UML Sequence Diagram"),
        ("11", "Frontend & OAuth Test Cases"),
        ("12", "Project Demo & Mobile Walkthrough"),
    ]

    for idx, (num, title) in enumerate(col1_items):
        y_pos = Inches(1.6 + idx * 0.9)
        card = s2.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(0.9), y_pos, Inches(5.5), Inches(0.75))
        card.fill.solid()
        card.fill.fore_color.rgb = WHITE
        card.line.color.rgb = BORDER_COLOR
        card.line.width = Pt(1)

        # Number badge
        nb = s2.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(1.05), y_pos + Inches(0.12), Inches(0.75), Inches(0.5))
        nb.fill.solid()
        nb.fill.fore_color.rgb = PRIMARY
        nb.line.fill.background()
        tf_nb = nb.text_frame
        p_nb = tf_nb.paragraphs[0]
        p_nb.text = num
        p_nb.alignment = PP_ALIGN.CENTER
        p_nb.font.bold = True
        p_nb.font.size = Pt(13)
        p_nb.font.color.rgb = WHITE

        # Text
        tb = s2.shapes.add_textbox(Inches(1.95), y_pos + Inches(0.12), Inches(4.3), Inches(0.5))
        tf_t = tb.text_frame
        p_t = tf_t.paragraphs[0]
        p_t.text = title
        p_t.font.bold = True
        p_t.font.size = Pt(13)
        p_t.font.color.rgb = DARK_NAVY

    for idx, (num, title) in enumerate(col2_items):
        y_pos = Inches(1.6 + idx * 0.9)
        card = s2.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(6.9), y_pos, Inches(5.5), Inches(0.75))
        card.fill.solid()
        card.fill.fore_color.rgb = WHITE
        card.line.color.rgb = BORDER_COLOR
        card.line.width = Pt(1)

        nb = s2.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(7.05), y_pos + Inches(0.12), Inches(0.75), Inches(0.5))
        nb.fill.solid()
        nb.fill.fore_color.rgb = DARK_NAVY
        nb.line.fill.background()
        tf_nb = nb.text_frame
        p_nb = tf_nb.paragraphs[0]
        p_nb.text = num
        p_nb.alignment = PP_ALIGN.CENTER
        p_nb.font.bold = True
        p_nb.font.size = Pt(13)
        p_nb.font.color.rgb = WHITE

        tb = s2.shapes.add_textbox(Inches(7.95), y_pos + Inches(0.12), Inches(4.3), Inches(0.5))
        tf_t = tb.text_frame
        p_t = tf_t.paragraphs[0]
        p_t.text = title
        p_t.font.bold = True
        p_t.font.size = Pt(13)
        p_t.font.color.rgb = DARK_NAVY

    # Helper function to add bullet list slides
    def add_bullet_slide(slide_title, category_tag, bullets, right_card_info=None):
        slide = prs.slides.add_slide(blank_layout)
        add_header(slide, slide_title, category_tag)

        # Left Card (Bullets)
        w_left = Inches(7.8) if right_card_info else Inches(11.733)
        card = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(0.8), Inches(1.5), w_left, Inches(5.6))
        card.fill.solid()
        card.fill.fore_color.rgb = WHITE
        card.line.color.rgb = BORDER_COLOR
        card.line.width = Pt(1.2)

        tb = slide.shapes.add_textbox(Inches(1.1), Inches(1.7), w_left - Inches(0.6), Inches(5.2))
        tf = tb.text_frame
        tf.word_wrap = True

        for i, text in enumerate(bullets):
            p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
            p.text = f"●  {text}"
            p.font.size = Pt(15)
            p.font.color.rgb = TEXT_DARK
            p.font.bold = False
            p.space_after = Pt(14)

        # Right Summary / Callout Card if present
        if right_card_info:
            r_card = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(8.9), Inches(1.5), Inches(3.633), Inches(5.6))
            r_card.fill.solid()
            r_card.fill.fore_color.rgb = CARD_BG
            r_card.line.color.rgb = PRIMARY
            r_card.line.width = Pt(1.5)

            rtb = slide.shapes.add_textbox(Inches(9.1), Inches(1.8), Inches(3.2), Inches(5.0))
            rtf = rtb.text_frame
            rtf.word_wrap = True

            rp0 = rtf.paragraphs[0]
            rp0.text = right_card_info["title"]
            rp0.font.size = Pt(15)
            rp0.font.bold = True
            rp0.font.color.rgb = PRIMARY
            rp0.space_after = Pt(12)

            for line in right_card_info["points"]:
                rp = rtf.add_paragraph()
                rp.text = f"✔ {line}"
                rp.font.size = Pt(12.5)
                rp.font.color.rgb = TEXT_DARK
                rp.space_after = Pt(10)

        return slide

    # =========================================================================
    # SLIDE 3: INTRODUCTION & BACKGROUND
    # =========================================================================
    s3_bullets = [
        "Rapid rise in lifestyle chronic diseases.",
        "Manual food journaling causes user dropout.",
        "Existing apps lack Indian cuisine support.",
        "Computer vision enables automated meal recognition.",
        "Instant macronutrient analysis from single image.",
        "Clinical personalization tailored to Indian diets.",
        "Evidence based IFCT nutrition database integration.",
        "Mobile companion for daily dietary wellness.",
    ]
    s3_right = {
        "title": "Clinical Focus",
        "points": [
            "Indian Food Composition Tables",
            "Mifflin-St Jeor Energy Equation",
            "Real-time Glycemic Warnings",
            "Continuous Macro Tracking",
            "Multimodal Vision AI Engine",
        ]
    }
    add_bullet_slide("Introduction & Background", "01 • FOUNDATION", s3_bullets, s3_right)

    # =========================================================================
    # SLIDE 4: PROBLEM STATEMENT
    # =========================================================================
    s4_bullets = [
        "Manual calorie logging is highly tedious.",
        "Complex mixed Indian dishes defy estimation.",
        "High user attrition in tracking applications.",
        "Lack of real-time clinical macronutrient feedback.",
        "Absence of culturally aware dietary advice.",
        "No conversational guidance during meal selection.",
        "Poor adherence among diabetic cardiac patients.",
        "Need for unified seamless mobile tracker.",
    ]
    s4_right = {
        "title": "Identified Gaps",
        "points": [
            "Manual Portions Inaccuracy: >40%",
            "Generic Western Food Databases",
            "Lack of Glycemic Index Context",
            "Zero Conversational Mentorship",
            "Disjointed Health Record Keeping",
        ]
    }
    add_bullet_slide("Problem Statement", "02 • CHALLENGES ADDRESSED", s4_bullets, s4_right)

    # =========================================================================
    # SLIDE 5: SURVEY OF TECHNOLOGY USED
    # =========================================================================
    s5_bullets = [
        "React Native for cross-platform mobile client.",
        "Expo framework for native sensor runtime.",
        "Google Gemini Vision for multimodal recognition.",
        "Firebase Authentication for secure Google OAuth.",
        "Cloud Firestore for clinical database persistence.",
        "Node.js Express for microservice API orchestration.",
        "IFCT 2017 for authentic nutrient mapping.",
        "Jest and Detox for automated testing.",
    ]
    s5_right = {
        "title": "Tech Stack Highlights",
        "points": [
            "Frontend: React Native / Expo 54",
            "AI Vision: Gemini 1.5 Multimodal",
            "Cloud: Firebase & Cloud Firestore",
            "Backend: Node.js & REST APIs",
            "Standard: RFC 7636 PKCE OAuth",
        ]
    }
    add_bullet_slide("Survey of Technology Used", "03 • ARCHITECTURE & TOOLS", s5_bullets, s5_right)

    # =========================================================================
    # SLIDE 6: SYSTEM REQUIREMENTS - FUNCTIONAL
    # =========================================================================
    s6_bullets = [
        "Capture and compress meal photographs directly.",
        "Detect and itemize multiple Indian dishes.",
        "Compute calories and macronutrient ratios instantly.",
        "Provide conversational diet advice via chat.",
        "Calculate daily BMR and caloric budgets.",
        "Store historical meal logs in Firestore.",
        "Generate clinical alerts for high sodium.",
        "Support seamless Google OAuth account authentication.",
    ]
    s6_right = {
        "title": "System Parameters",
        "points": [
            "Image Analysis Latency: < 2.5s",
            "Recognition Accuracy: > 88%",
            "Offline Fallback: Local Cache",
            "Platform: iOS 15+ & Android 9+",
            "Security: Firebase Security Rules",
        ]
    }
    add_bullet_slide("System Requirements (Functional)", "04 • SPECIFICATIONS", s6_bullets, s6_right)

    # Helper function for Diagram Slides
    def add_diagram_slide(slide_title, category_tag, image_path, bullets):
        slide = prs.slides.add_slide(blank_layout)
        add_header(slide, slide_title, category_tag)

        # Left: Diagram Image Card
        card_img = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(0.8), Inches(1.4), Inches(7.5), Inches(5.7))
        card_img.fill.solid()
        card_img.fill.fore_color.rgb = WHITE
        card_img.line.color.rgb = BORDER_COLOR
        card_img.line.width = Pt(1.2)

        if os.path.exists(image_path):
            slide.shapes.add_picture(image_path, Inches(0.95), Inches(1.55), width=Inches(7.2))

        # Right: Key Observations Bullets Card
        card_text = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(8.5), Inches(1.4), Inches(4.033), Inches(5.7))
        card_text.fill.solid()
        card_text.fill.fore_color.rgb = CARD_BG
        card_text.line.color.rgb = PRIMARY
        card_text.line.width = Pt(1.5)

        tb = slide.shapes.add_textbox(Inches(8.7), Inches(1.6), Inches(3.6), Inches(5.3))
        tf = tb.text_frame
        tf.word_wrap = True

        p_head = tf.paragraphs[0]
        p_head.text = "Key Architecture Points"
        p_head.font.size = Pt(15)
        p_head.font.bold = True
        p_head.font.color.rgb = PRIMARY
        p_head.space_after = Pt(12)

        for b in bullets:
            p = tf.add_paragraph()
            p.text = f"●  {b}"
            p.font.size = Pt(12)
            p.font.color.rgb = TEXT_DARK
            p.space_after = Pt(9)

        return slide

    # =========================================================================
    # SLIDE 7: GANTT CHART
    # =========================================================================
    s7_img = "diagrams/fig_3_1_gantt_chart.png" if os.path.exists("diagrams/fig_3_1_gantt_chart.png") else "diagrams/fig_7_1_gantt_chart.png"
    s7_bullets = [
        "Requirement gathering and literature study completed.",
        "System modeling and UML architecture finalized.",
        "Gemini multimodal backend service pipeline integrated.",
        "React Native mobile user screens developed.",
        "Firebase OAuth and database rules deployed.",
        "Functional validation and unit testing executed.",
        "Field documentation and report submission accomplished.",
    ]
    add_diagram_slide("Project Timeline (Gantt Chart)", "05 • PROJECT LIFECYCLE", s7_img, s7_bullets)

    # =========================================================================
    # SLIDE 8: BASIC MODULES
    # =========================================================================
    s8_bullets = [
        "User Authentication: Secure multiplatform OAuth login.",
        "Vision Scanner: Camera meal capture pipeline.",
        "Nutrition Engine: Calorie and macro calculator.",
        "Clinical Diet Recommender: Personalized meal planner.",
        "Interactive AI Mentor: Conversational dietary assistant.",
        "Meal Journal & Logs: Historical tracking store.",
        "Health Analytics Dashboard: Visual dietary trends.",
        "Profile & Goals: BMR biometric manager.",
    ]
    s8_right = {
        "title": "Module Cohesion",
        "points": [
            "Loosely coupled modular design",
            "Single responsibility per service",
            "Centralized Auth & User State",
            "Async background API dispatch",
            "Offline persistent caching",
        ]
    }
    add_bullet_slide("Basic Architectural Modules", "06 • CORE MODULES", s8_bullets, s8_right)

    # =========================================================================
    # SLIDE 9: ER DIAGRAM
    # =========================================================================
    s9_bullets = [
        "User Profile stores biometrics and BMR.",
        "Meal Record captures daily dining events.",
        "Food Item stores authentic nutrient densities.",
        "Nutrition Goal tracks daily target budgets.",
        "One-to-many relationship between User and Meals.",
        "Many-to-many relationship between Meals and Items.",
        "Optimized relational normalization for fast retrieval.",
    ]
    add_diagram_slide("Entity Relationship (ER) Diagram", "07 • DATABASE DESIGN", "diagrams/fig_4_4_erd_diagram.png", s9_bullets)

    # =========================================================================
    # SLIDE 10: DFD DIAGRAM LEVEL 2
    # =========================================================================
    s10_bullets = [
        "Process 2.1: Image compression and base64.",
        "Process 2.2: Gemini multimodal vision inference.",
        "Process 2.3: Food classification and portions.",
        "Process 2.4: IFCT Indian nutrient calculation.",
        "Process 2.5: User calorie budget validation.",
        "Data Store D1: User clinical profile.",
        "Data Store D3: Firestore meal journal.",
    ]
    add_diagram_slide("Data Flow Diagram (DFD Level 2)", "08 • PROCESS DECOMPOSITION", "diagrams/fig_dfd_level2.png", s10_bullets)

    # =========================================================================
    # SLIDE 11: USE CASE DIAGRAM
    # =========================================================================
    s11_bullets = [
        "Primary Actor: Registered Mobile App User.",
        "Secondary Actor: Google Gemini Cloud AI.",
        "Use Case: Scan meal via camera.",
        "Use Case: Calculate calories and macros.",
        "Use Case: Consult AI Diet Mentor.",
        "Use Case: Log meals and track.",
        "Use Case: Set clinical calorie targets.",
    ]
    add_diagram_slide("UML Use Case Diagram", "09 • SYSTEM ACTORS & ACTIONS", "diagrams/fig_4_1_use_case_diagram.png", s11_bullets)

    # =========================================================================
    # SLIDE 12: SEQUENCE DIAGRAM
    # =========================================================================
    s12_bullets = [
        "User captures food photo via camera.",
        "Client dispatches payload to backend microservice.",
        "Backend sends image to Gemini AI.",
        "Gemini returns itemized dishes in JSON.",
        "Nutrition Engine maps calories and macros.",
        "Meal entry is saved in Firestore.",
        "Real-time macro dashboard updates immediately.",
    ]
    add_diagram_slide("UML Sequence Diagram", "10 • TEMPORAL INTERACTION FLOW", "diagrams/fig_4_3_sequence_diagram.png", s12_bullets)

    # =========================================================================
    # SLIDE 13: TEST CASES (FRONTEND & GOOGLE OAUTH ONLY)
    # =========================================================================
    s13 = prs.slides.add_slide(blank_layout)
    add_header(s13, "Frontend & Google OAuth Test Cases", "11 • FRONTEND QUALITY ASSURANCE")

    # Table of Test Cases
    table_shape = s13.shapes.add_table(8, 5, Inches(0.8), Inches(1.5), Inches(11.733), Inches(5.5))
    table = table_shape.table

    # Column widths
    table.columns[0].width = Inches(2.2) # Module
    table.columns[1].width = Inches(1.1) # TC ID
    table.columns[2].width = Inches(4.1) # Test Scenario
    table.columns[3].width = Inches(3.2) # Expected Outcome
    table.columns[4].width = Inches(1.133) # Status

    headers = ["Frontend Module", "Test ID", "Test Scenario", "Expected Outcome", "Status"]
    for c_idx, h in enumerate(headers):
        cell = table.cell(0, c_idx)
        cell.fill.solid()
        cell.fill.fore_color.rgb = DARK_NAVY
        p = cell.text_frame.paragraphs[0]
        p.text = h
        p.font.bold = True
        p.font.size = Pt(11.5)
        p.font.color.rgb = WHITE
        p.alignment = PP_ALIGN.CENTER

    test_data = [
        ("Google OAuth 2.0", "TC-01", "Launch native Google Sign-In sheet via PKCE", "Returns auth code & sets Firebase session", "PASS"),
        ("Login Screen UI", "TC-02", "Submit valid email & password on LoginScreen", "Validates inputs & routes to Dashboard", "PASS"),
        ("Registration & OTP", "TC-03", "Submit registration form with new email", "Opens 6-digit OTP modal with 60s timer", "PASS"),
        ("Onboarding Wizard", "TC-04", "Complete 7-step user biometric questionnaire", "Saves user profile & unlocks main tabs", "PASS"),
        ("Bottom Navigation", "TC-05", "Switch tabs (Home, Scan, Logs, Chat, Profile)", "Smooth active tab state without lag", "PASS"),
        ("Dashboard Macro Ring", "TC-06", "Render daily calorie and macro target cards", "Displays visual progress rings correctly", "PASS"),
        ("1-Tap Demo Mode", "TC-07", "Tap 'Instant Clinical Demo' button on Login", "Bypasses form & loads verified test user", "PASS"),
    ]

    for r_idx, row in enumerate(test_data, start=1):
        for c_idx, val in enumerate(row):
            cell = table.cell(r_idx, c_idx)
            cell.fill.solid()
            cell.fill.fore_color.rgb = WHITE if r_idx % 2 == 1 else CARD_BG
            p = cell.text_frame.paragraphs[0]
            p.text = val
            p.font.size = Pt(11)
            p.font.color.rgb = TEXT_DARK
            if c_idx in (1, 4):
                p.alignment = PP_ALIGN.CENTER
            if c_idx == 4:
                p.font.bold = True
                p.font.color.rgb = RGBColor(16, 185, 129) # Emerald Green

    # =========================================================================
    # SLIDE 14: DEMO OF PROJECT
    # =========================================================================
    s14_bullets = [
        "Live mobile application running on device.",
        "One-tap Google OAuth secure user onboarding.",
        "Instant camera meal capture and scanning.",
        "Real-time calorie and macronutrient breakdown.",
        "Interactive consultation with AI Diet Mentor.",
        "Automated meal journaling and history logging.",
        "Daily clinical calorie budget progress tracking.",
        "Clinical summary export for healthcare providers.",
    ]
    s14_right = {
        "title": "Live Demonstration",
        "points": [
            "Step 1: 1-Tap Google Sign-In",
            "Step 2: Profile & BMR Setup",
            "Step 3: Food Photo Analysis",
            "Step 4: Macro Journal Review",
            "Step 5: AI Mentor Chat Advice",
        ]
    }
    add_bullet_slide("Project Demonstration & Walkthrough", "12 • LIVE DEMO", s14_bullets, s14_right)

    # Save presentation
    output_filename = "MealMentor_AI_Presentation.pptx"
    try:
        prs.save(output_filename)
        print(f"Successfully generated PowerPoint presentation: {os.path.abspath(output_filename)}")
    except PermissionError:
        output_filename = "MealMentor_AI_Presentation_Updated.pptx"
        prs.save(output_filename)
        print(f"File was locked in PowerPoint. Saved updated version to: {os.path.abspath(output_filename)}")

if __name__ == "__main__":
    create_deck()

