# CHAPTER 3: REQUIREMENTS AND ANALYSIS

## 3.1 Problem Definition

Maintaining optimal nutritional health is essential for preventing and managing lifestyle diseases such as Type-2 diabetes, hypertension, cardiovascular conditions, obesity, and gastrointestinal disorders. In India and worldwide, millions of individuals struggle with maintaining a balanced diet due to busy urban lifestyles, lack of nutritional knowledge, and the sheer inconvenience of conventional dietary tracking methods.

Traditional food tracking applications rely heavily on manual text logging. Users must search through extensive databases containing thousands of food items, manually select portion sizes in unfamiliar measurement units (e.g., fluid ounces, dry ounces, grams), and manually calculate aggregated macronutrients. This manual paradigm creates extreme friction. Medical research and behavioral studies indicate that over 60% of users abandon traditional dietary logging apps within the first two weeks due to "logging fatigue" and user interface exhaustion. Furthermore, self-reported portion estimates are notoriously inaccurate, frequently underestimating calorie intake by 20% to 50%.

Another fundamental limitation in the current digital health ecosystem is the complete isolation of clinical diagnostics from daily dietary decisions. When individuals undergo diagnostic blood tests—such as fasting blood glucose, HbA1c, lipid profiles, liver function, or vitamin panels—the resulting medical reports remain trapped in static PDF documents or printed paper slips. Existing fitness applications do not incorporate these clinical biomarkers into their recommendation logic. A user with elevated triglycerides or pre-diabetic blood glucose levels receives the exact same generic diet tips as a healthy athletic user.

Consulting professional clinical dietitians and nutritionists provides tailored guidance, but personal consultations cost between ₹500 and ₹2,500 per visit, making continuous expert dietary oversight financially inaccessible to the broader public. 

The **MealMentor AI** project directly addresses these challenges by developing an intelligent, AI-powered mobile nutrition ecosystem. By leveraging cutting-edge Multimodal Artificial Intelligence, computer vision, and Large Language Models (LLMs), MealMentor AI transforms food logging from a tedious manual chore into a seamless, one-tap visual interaction while bridging the divide between diagnostic medical biomarkers and personalized daily meal choices.

The main problems identified for the system are:

* **Friction and Fatigue in Manual Food Logging**: Searching text databases and guessing weights creates high cognitive load, resulting in over 60% early user abandonment.
* **Inaccurate Caloric and Portion Self-Reporting**: Manual estimation of composite cooked meals (especially complex Indian dishes like curries, thalis, and biryanis) leads to severe inaccuracies.
* **Clinical Diagnostic Disconnect**: Medical lab reports (HbA1c, lipid profile, thyroid, glucose) remain isolated and are never integrated into daily dietary choices.
* **Prohibitive Cost of Professional Dietitians**: Continuous personalized guidance from certified nutritionists is financially out of reach for a majority of citizens.
* **Lack of Real-Time Contextual Adaptation**: Generic apps provide static calorie numbers without considering a user's real-time remaining calorie budget, allergies, or specific health conditions.

---

## 3.2 Requirement Specification

The requirement specification establishes the complete operational functions, constraints, and quality benchmarks for the MealMentor AI platform. These requirements ensure that the system delivers accurate multimodal food analysis, seamless mobile interactions, resilient cloud processing, and clinical-grade privacy.

### 3.2.1 Functional Requirements

* **User Authentication & Session Management**: The system shall provide secure user registration, salted cryptographic login, and token-based session persistence using JSON Web Tokens (JWT).
* **Comprehensive Health Profile Setup**: The system shall allow users to configure demographic parameters (age, biological sex, height, weight), physical activity levels, dietary preferences (vegetarian, vegan, keto, Jain), food allergies, and clinical conditions (diabetes, hypertension, hyperlipidemia).
* **Camera Capture & Image Ingestion**: The system shall enable users to capture high-resolution food photographs using the native mobile camera or select existing images from the device gallery.
* **Multimodal Visual Food Recognition**: The system shall utilize multimodal foundation models (Azure OpenAI GPT-4o / Gemini Flash) to recognize composite food items, multi-ingredient thalis, and beverages from uploaded photographs.
* **Automated Portion & Nutrient Extraction**: The system shall automatically estimate portion quantities (in grams and standard servings) and compute total calories, protein, carbohydrates, fats, dietary fiber, and micronutrients.
* **Nutritional Journal & Meal Logging**: The system shall allow users to confirm, edit, and categorize meals (Breakfast, Lunch, Dinner, Snack) into an encrypted persistent relational database.
* **Real-Time Caloric Budget & Target Tracking**: The system shall compute personalized Basal Metabolic Rate (BMR) and Total Daily Energy Expenditure (TDEE) using the Mifflin-St Jeor equation, dynamically recalculating remaining daily calorie and macronutrient budgets upon each meal logged.
* **Medical Lab Report OCR & Biomarker Parsing**: The system shall allow users to upload diagnostic health reports (PDFs/images), automatically extracting critical clinical biomarkers (fasting glucose, HbA1c, LDL/HDL cholesterol, Vitamin D3, serum creatinine) into structured JSON data.
* **Context-Aware AI Dietitian Consultation**: The system shall provide an interactive conversational AI interface capable of answering dietary queries by dynamically combining the user's medical profile, diagnostic lab markers, and current day's consumed nutrition.
* **Interactive Analytics & Progress Visualization**: The system shall render interactive SVG charts (donut macro rings, 7-day calorie trend lines, weekly radar charts) illustrating nutritional intake over daily, weekly, and monthly periods.
* **RESTful Backend Communication**: The mobile client shall communicate with the cloud backend through secure, versioned RESTful API endpoints utilizing JSON payloads and multipart stream transfers.

### 3.2.2 Non-Functional Requirements

* **Usability & Aesthetic Experience**: The user interface shall provide an intuitive, modern, squircle-based aesthetic with responsive touch targets, smooth transitions, and minimal text entry to guarantee maximum accessibility across all age groups.
* **Performance & Low Latency**: Visual food analysis and nutrient extraction shall return within 2.5 to 3.5 seconds over standard 4G/5G mobile connections; local database queries and dashboard charts shall render in under 300 milliseconds.
* **Reliability & Fault Tolerance**: The backend shall employ robust error handling, schema validators, and fallback mechanisms to gracefully handle invalid image formats, API rate limits, or network timeouts without crashing the mobile client.
* **Data Security & Privacy**: All communications shall be enforced over HTTPS with TLS 1.3 encryption. Passwords shall be hashed using Bcrypt with a minimum salt work factor of 10. Medical lab reports and personal health data shall be protected through strict access control policies.
* **Scalability**: The backend architecture (Node.js/Express) and relational database (PostgreSQL) shall support horizontal scaling and high concurrency, accommodating multi-user simultaneous image processing.
* **Maintainability**: The project shall follow clean architectural boundaries, modular React Native components, decoupled Express routing layers, and strongly typed database migrations.
* **Cross-Device Compatibility**: The client application shall run smoothly across modern Android smartphones running Android OS 10.0 (API Level 29) and higher, with automatic layout scaling for various screen densities (hdpi to xxxhdpi).
* **Network Requirement**: While historical logged meals can be viewed offline via client-side cache, visual food recognition, AI chatbot consultations, and lab report parsing require an active internet connection.

---

## 3.3 Planning and Scheduling

Developing an intelligent multimodal application like MealMentor AI requires structured project planning to balance mobile interface development, backend microservice integration, database optimization, and cloud AI prompt engineering within academic project timelines.

### 3.3.1 Project Planning Process

The MealMentor AI engineering lifecycle is divided into eight systematic phases:

1. **Requirement Analysis**: Identifying user dietary challenges, clinical diagnostic bottlenecks, and formulating functional and non-functional specifications.
2. **Technology Selection**: Comparing and finalizing the technology stack: React Native (Expo SDK) for the mobile frontend, Node.js and Express.js for backend APIs, PostgreSQL with pgvector for relational and vector data, and Azure OpenAI / Gemini Flash for multimodal inference.
3. **System & Architectural Design**: Preparing end-to-end data flow diagrams, UML use case specifications, entity relationship models, database table schemas, and UI wireframes.
4. **Frontend Development**: Building mobile screens, organic UI component cards, camera viewfinder controls, navigation stacks, and SVG chart widgets.
5. **Backend & Database Implementation**: Setting up PostgreSQL tables, pgvector extensions, JWT authorization middleware, multipart image handlers (Multer), and RESTful controllers.
6. **AI Pipeline Integration & Prompt Engineering**: Developing vision analysis prompts, portion size estimation heuristics, lab report OCR parsing algorithms, and context-assembling algorithms for the AI Dietitian chatbot.
7. **System Integration & Testing**: Conducting API integration tests, prompt accuracy audits on diverse Indian and international dishes, usability assessments, and performance profiling.
8. **Cloud Deployment & Project Documentation**: Deploying the backend to Microsoft Azure App Service, provisioning Azure PostgreSQL Flexible Server, generating production Android APK binaries, and compiling the formal academic report.

### 3.3.2 Scheduling Process

The project schedule spans a rigorous 20-week timeline, organized across distinct milestones to ensure timely delivery and parallel task execution.

**Table 3.1: Project Planning and Scheduling**

| Activity | Main Work | Phase / Stage | Timeline |
| :--- | :--- | :--- | :--- |
| **Requirement Analysis** | Problem definition, literature review, functional & non-functional requirements | Initial | Weeks 1 – 2 |
| **Technology Survey** | Evaluating frontend frameworks, backend runtimes, databases, and AI models | Initial | Weeks 2 – 3 |
| **System Architecture Design** | UML modeling (Use Case, Activity, Sequence, ERD), database schema design | Design | Weeks 3 – 4 |
| **Environment & Cloud Setup** | Azure PostgreSQL + pgvector provisioning, Blob Storage configuration, Expo init | Development | Weeks 4 – 5 |
| **Frontend UI Development** | React Native screens (Dashboard, Scanner, Journal, Chat, Reports, Profile) | Development | Weeks 5 – 10 |
| **Backend REST API Dev** | Express.js routes, JWT auth, Multer upload handlers, database query layer | Development | Weeks 6 – 11 |
| **Multimodal AI Integration** | Vision prompt tuning, food segmentation, lab report OCR parser, chat engine | Development | Weeks 9 – 14 |
| **Interactive Analytics Engine** | Aggregation queries, daily summaries rollup, SVG line charts and radar plots | Development | Weeks 12 – 15 |
| **System Testing & Validation** | Functional test cases, food recognition accuracy verification, edge cases | Testing | Weeks 16 – 18 |
| **Cloud Deployment & APK** | Azure App Service backend deployment, EAS Android APK build, final testing | Final | Weeks 18 – 19 |
| **Documentation & Reporting** | Academic report writing, screenshot compilation, viva and demo preparation | Final | Weeks 19 – 20 |

### 3.3.3 Techniques Used for Scheduling: Gantt Chart (Bar Chart)

To visually schedule, track dependencies, and manage milestone deadlines, a Gantt Chart technique is employed. The chart maps all 9 engineering phases across the 20-week duration, clearly showing overlapping development efforts where the frontend and backend are engineered concurrently while AI pipelines are iteratively tuned against real-world test images.

```
+----------------------------------------------------------------------------------------------------+
|                                GANTT CHART - PROJECT SCHEDULE (20 WEEKS)                           |
+----------------------------------------------------+----+----+----+----+----+----+----+----+----+----+
| Activities / Phases                                | M1 | M2 | M3 | M4 | M5 | M6 | M7 | M8 | M9 | M10|
+----------------------------------------------------+----+----+----+----+----+----+----+----+----+----+
| P1: Environment & Cloud Provisioning (W1-2)        | ■■ |    |    |    |    |    |    |    |    |    |
| P2: User Auth & Health Profiling (W3-4)            |    | ■■ |    |    |    |    |    |    |    |    |
| P3: Multimodal Food Vision Pipeline (W5-7)         |    |  ■ | ■■ |    |    |    |    |    |    |    |
| P4: Daily Meal Logging & Journaling (W8-9)         |    |    |    | ■■ |    |    |    |    |    |    |
| P5: Interactive Analytics & Charts (W10-11)        |    |    |    |  ■ | ■■ |    |    |    |    |    |
| P6: Context-Aware AI Dietitian (W12-14)            |    |    |    |    |    | ■■ | ■  |    |    |    |
| P7: Medical Lab Report OCR Parser (W15-16)         |    |    |    |    |    |    |  ■ | ■■ |    |    |
| P8: System Testing & Security Auditing (W17-18)    |    |    |    |    |    |    |    |    | ■■ |    |
| P9: Cloud Deployment & Final APK (W19-20)          |    |    |    |    |    |    |    |    |    | ■■ |
+----------------------------------------------------+----+----+----+----+----+----+----+----+----+----+
```

*(Refer to Figure 3.1 below for the comprehensive, high-resolution project schedule Gantt chart).*

![Figure 3.1: Gantt Chart for MealMentor AI Project](diagrams/fig_3_1_gantt_chart.png)

---

## 3.4 Software Requirements

The software environment encompasses both the developer tooling required to engineer, debug, and package the application, and the client-side software stack necessary to execute the mobile application smoothly.

### 3.4.1 Developer-Side

* **Operating System**: Microsoft Windows 11 (64-bit), macOS Sonoma, or Ubuntu Linux 22.04 LTS.
* **Integrated Development Environment (IDE)**: Visual Studio Code with ESLint, Prettier, React Native Tools, and Tailwind/CSS extensions.
* **Frontend Mobile Toolset**: Node.js 20 LTS, Expo CLI (`v51.0+`), React Native (`v0.74+`), Android Studio with Android Virtual Device (AVD) emulator.
* **Backend Runtime & Framework**: Node.js runtime environment (version 20.x LTS), Express.js (`v4.19+`).
* **Database Management System**: PostgreSQL 15+ with `pgvector` extension enabled, managed via PgAdmin 4 / DBeaver.
* **Cloud & AI Foundation Services**: Microsoft Azure Cloud (App Service Linux B1, Azure Blob Storage, Azure PostgreSQL Flexible Server), Azure OpenAI Service / Google AI Studio (Gemini Flash).
* **API Testing & Version Control**: Postman Desktop Client (for RESTful endpoint verification), Git and GitHub for collaborative source control.
* **Package Manager**: `npm` (Node Package Manager) version 10+.

### 3.4.2 Client-Side

* **Mobile Operating System**: Google Android OS 10.0 (API Level 29) or higher.
* **Runtime Application**: MealMentor AI standalone `.apk` package (built via EAS / Gradle) or Expo Go client for development testing.
* **Native Permissions Required**:
  * *Camera Access*: Permission to capture live photographs of meals for visual AI recognition.
  * *Photo Gallery / Storage Access*: Permission to select meal photos and upload diagnostic blood report documents (PDF/JPG/PNG).
  * *Internet Connectivity*: Permission to transmit API requests and receive AI inference responses.

---

## 3.5 Hardware Requirements

Because MealMentor AI utilizes a lightweight mobile client architecture coupled with serverless cloud AI inference, the application does not require specialized hardware sensors, IoT scales, or local GPU accelerators on the user's smartphone.

### 3.5.1 Developer-Side

**Table 3.2: Developer-Side Hardware Requirements**

| Component | Minimum Specification | Recommended Specification |
| :--- | :--- | :--- |
| **Computer System** | Modern Laptop or Desktop PC | Quad-Core / Octa-Core Workstation |
| **Processor (CPU)** | Intel Core i5 (8th Gen) or AMD Ryzen 5 | Intel Core i7 / i9 (12th Gen+) or Apple Silicon M-Series |
| **System Memory (RAM)** | 8 GB DDR4 | 16 GB or 32 GB DDR4/DDR5 (for smooth emulator + backend execution) |
| **Internal Storage** | 256 GB SSD (Solid State Drive) | 512 GB NVMe M.2 SSD with at least 50 GB free space |
| **Display Resolution** | 1366 x 768 pixels | 1920 x 1080 (Full HD) or higher |
| **Internet Connection** | 10 Mbps stable broadband | 50+ Mbps high-speed fiber connection |

### 3.5.2 Client-Side

**Table 3.3: Client-Side Hardware Requirements**

| Component | Minimum Specification | Recommended Specification |
| :--- | :--- | :--- |
| **Target Device** | Android Smartphone or Tablet | Modern Android Smartphone |
| **Processor (SoC)** | 1.6 GHz Quad-Core ARM Processor | 2.2 GHz+ Octa-Core Snapdragon / MediaTek Processor |
| **System Memory (RAM)** | 3 GB RAM | 4 GB to 8 GB RAM |
| **Camera Hardware** | 5 Megapixel camera | 12 Megapixel or higher with autofocus and LED flash |
| **Available Storage** | 100 MB free device storage | 250 MB free storage (for local cache and report previews) |
| **Display Screen** | 5.5-inch Touchscreen (720p HD) | 6.1-inch or larger AMOLED / IPS (1080p FHD) |
| **Network Hardware** | 3G / 4G LTE cellular data | 4G LTE, 5G, or stable Wi-Fi connection |

---

## 3.6 Preliminary Product Description

MealMentor AI is architected as an intelligent end-to-end nutrition ecosystem structured around nine cohesive, interconnected functional modules:

1. **Authentication & Session Onboarding Module**: Manages initial user account creation, salted Bcrypt password hashing, and stateless JWT token issuance, allowing users to safely log into their private health environment.
2. **Health Profile & Metabolic Calculator Module**: Captures personal baseline parameters (age, height, weight, activity multiplier, health goals, dietary preferences, and allergies) and computes exact basal caloric requirements using clinical equations.
3. **Camera & Image Capture Module**: Provides an intuitive native camera viewfinder interface equipped with flash toggle, autofocus, grid alignment guides, and instant gallery upload capabilities.
4. **Multimodal AI Vision & Nutrition Estimation Module**: Streams food photographs to cloud vision foundation models, accurately isolating individual items, segmenting portions, and calculating total calories and macronutrient splits (protein, carbohydrates, fats, fiber).
5. **Interactive Meal Confirmation & Journaling Module**: Presents the user with a breakdown of detected food items and enables manual portion fine-tuning before committing the meal to the persistent database.
6. **Daily Calorie & Macro Budget Tracking Module**: Maintains a dynamic live tally of daily nutritional targets, displaying animated radial rings and progress bars representing remaining calorie deficits or surpluses.
7. **Medical Lab Report OCR & Biomarker Parsing Module**: Ingests clinical blood test reports in PDF or image format, runs document intelligence OCR, and structures diagnostic biomarkers (glucose, HbA1c, cholesterol, vitamins) into normalized JSON schemas.
8. **Context-Aware AI Dietitian Chat Module**: Hosts a conversational LLM consultation interface that synthesizes the user's clinical bloodwork, physical profile, and today's accumulated nutritional deficits to provide actionable, clinically sound dietary guidance.
9. **Visual Analytics & Trend Reporting Module**: Aggregates longitudinal dietary logs into interactive SVG line charts, donut charts, and radar graphs, allowing users to track their long-term health trajectory over weeks and months.

---

## 3.7 Conceptual Models

### 3.7.1 Software Development Life Cycle (SDLC)

The Software Development Life Cycle for MealMentor AI follows an engineering paradigm tailored for AI-driven software development:

* **Planning**: Identifying the clinical gap in manual diet tracking, reviewing literature, and establishing feasibility.
* **Requirement Analysis**: Documenting detailed functional specifications, performance latency targets, and non-functional constraints.
* **Architectural Design**: Designing decoupled REST APIs, relational PostgreSQL schemas, vector embedding pipelines, and responsive mobile screen flows.
* **Development**: Implementing frontend React Native screens, Express.js backend microservices, and multimodal AI prompt engineering.
* **Testing & Validation**: Executing automated unit tests, API integration tests, and accuracy benchmarking across diverse food image datasets.
* **Deployment**: Hosting backend microservices on Microsoft Azure App Service, provisioning cloud databases, and compiling the standalone Android APK.
* **Maintenance & Iteration**: Monitoring API latency, auditing model responses, updating nutritional datasets, and incorporating user feedback.

### 3.7.2 Agile Model

The development of MealMentor AI utilizes the **Agile Scrum Methodology**. Because multimodal AI systems involve iterative prompt engineering, changing model responses, and continuous UI refinement, traditional Waterfall approaches are too rigid. 

Agile Scrum divides the 20-week project into five 2-week to 3-week iterative sprint cycles:

* **Incremental Feature Rollout**: Foundational features (authentication, camera capture) are completed in early sprints, while complex features (multimodal vision, AI dietitian context assembly, and lab report parsing) are built and validated in subsequent iterations.
* **Continuous Testing & Prompt Refinement**: Prompts for food recognition and medical document OCR are continuously refined after each sprint based on real-world test images.
* **High Adaptability**: System schemas, chart components, and AI model parameters can be adjusted without disrupting previously deployed modules.

![Figure 3.2: Agile Scrum Development Lifecycle for MealMentor AI](diagrams/fig_3_2_agile_model.png)

---
