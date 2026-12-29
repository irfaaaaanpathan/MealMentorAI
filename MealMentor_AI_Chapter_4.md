# CHAPTER 4: SYSTEM DESIGN

## 4.1 Basic Modules

The **MealMentor AI** architecture is structured as a collection of decoupled, cohesive software modules. Each module encapsulates a dedicated responsibility, interacting seamlessly across the mobile client (React Native / Expo), backend microservices (Node.js / Express), cloud data stores (Azure PostgreSQL with pgvector), and multimodal foundation AI APIs (Azure OpenAI / Gemini Flash).

* **Authentication & Identity Module**: Manages secure user onboarding, credential validation, salted password hashing using Bcrypt, and stateless session lifecycle management via JSON Web Tokens (JWT).
* **User Profile & Dietary Baseline Module**: Captures and maintains the user's demographic metrics, calculate Basal Metabolic Rate (BMR) and Total Daily Energy Expenditure (TDEE), stores dietary preferences, food allergies, and pre-existing medical conditions, and generates high-dimensional user profile embeddings.
* **Multimodal Food Vision & Nutrition Estimation Module**: Handles image ingestion from the mobile camera, streams multipart image payloads to cloud object storage, and orchestrates multimodal AI inference to identify food dishes, segment composite ingredients, and calculate portion sizes and macronutrient breakdowns.
* **Meal Logging & Nutritional Journal Module**: Provides interactive confirmation of detected meal components, allowing users to fine-tune portion weights before saving the meal records and associated nutrition items into the relational database.
* **Daily Tracking & Caloric Budgeting Module**: Aggregates caloric intake against personalized targets in real time, computing active caloric balances, macronutrient ratios (Protein, Carbohydrates, Fats), and updating daily summary records.
* **Context-Aware AI Dietitian Chat Module**: Assembles real-time user context—including today's consumed nutrients, remaining calorie budget, pre-existing health conditions, and parsed bloodwork biomarkers—and injects this enriched state into conversational LLM prompts to deliver hyper-personalized clinical dietary advice.
* **Medical Lab Report OCR & Diagnostic Module**: Ingests clinical blood test reports (PDFs/images), performs optical document intelligence to extract diagnostic biomarkers (fasting blood sugar, HbA1c, lipid profiles, vitamins), and stores structured clinical data.
* **Nutritional Analytics & Visual Reporting Module**: Executes high-performance analytical queries to generate time-series aggregations, powering interactive SVG charts (calorie trend lines, macro donut rings, and multi-nutrient radar graphs) across daily, weekly, and monthly intervals.

---

## 4.2 Database Design

The persistence tier of MealMentor AI is powered by **PostgreSQL (v15+)** augmented with the **pgvector** extension. This relational architecture ensures ACID compliance for user accounts, meal logs, and diagnostic metrics while enabling native high-dimensional vector similarity indexing for personalized recommendation embeddings.

### 4.2.1 Users Table Design

The `users` table stores core authentication credentials, biometric parameters, lifestyle goals, medical conditions, and vector embeddings for semantic personalization.

**Table 4.1: Users Table Design**

| Field | Data Type | Constraints | Description / Purpose |
| :--- | :--- | :--- | :--- |
| `id` | UUID | PRIMARY KEY, DEFAULT uuid_generate_v4() | Unique identifier for each registered user |
| `email` | VARCHAR(255) | UNIQUE, NOT NULL | User email address used for authentication |
| `password_hash` | VARCHAR(255) | NOT NULL | Salted cryptographic password hash (Bcrypt) |
| `age` | INT | CHECK (age > 0) | User age in years for metabolic calculations |
| `height` | NUMERIC(5,2) | CHECK (height > 0) | User height in centimeters (cm) |
| `weight` | NUMERIC(5,2) | CHECK (weight > 0) | User weight in kilograms (kg) |
| `goals` | VARCHAR(50) | NOT NULL | Target goal ('weight_loss', 'muscle_gain', 'maintenance') |
| `dietary_preferences` | VARCHAR(100)[] | DEFAULT '{}' | Array of diet tags ('vegetarian', 'vegan', 'keto') |
| `allergies` | VARCHAR(100)[] | DEFAULT '{}' | Array of food allergens ('nuts', 'dairy', 'gluten') |
| `health_conditions` | VARCHAR(100)[] | DEFAULT '{}' | Array of medical conditions ('diabetes', 'hypertension') |
| `profile_embedding` | vector(1536) | NULLABLE | 1536-dimensional vector embedding for semantic profile matching |
| `created_at` | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Timestamp of user registration |

### 4.2.2 Meals Table Design

The `meals` table records individual meal events logged by users, including meal type, descriptive title, and cloud image references.

**Table 4.2: Meals Table Design**

| Field | Data Type | Constraints | Description / Purpose |
| :--- | :--- | :--- | :--- |
| `id` | UUID | PRIMARY KEY, DEFAULT uuid_generate_v4() | Unique identifier for the meal log entry |
| `user_id` | UUID | REFERENCES users(id) ON DELETE CASCADE | Foreign key linking meal to the parent user |
| `meal_type` | VARCHAR(50) | NOT NULL | Category ('breakfast', 'lunch', 'dinner', 'snack') |
| `name` | VARCHAR(255) | NOT NULL | Summary name of the meal (e.g., 'Dal Tadka with 2 Rotis') |
| `image_url` | TEXT | NULLABLE | Secure URL to the meal photograph in Blob Storage |
| `logged_at` | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Timestamp when the meal was consumed and logged |

### 4.2.3 Nutrition Entries Table Design

The `nutrition_entries` table stores the granular breakdown of individual food items contained within a meal, capturing portion sizes, calories, macronutrients, and micronutrient vitamins/minerals.

**Table 4.3: Nutrition Entries Table Design**

| Field | Data Type | Constraints | Description / Purpose |
| :--- | :--- | :--- | :--- |
| `id` | UUID | PRIMARY KEY, DEFAULT uuid_generate_v4() | Unique identifier for the food item entry |
| `meal_id` | UUID | REFERENCES meals(id) ON DELETE CASCADE | Foreign key linking item to the parent meal |
| `food_name` | VARCHAR(255) | NOT NULL | Specific name of detected food item |
| `calories` | INT | NOT NULL, CHECK (calories >= 0) | Caloric content in kilocalories (kcal) |
| `protein` | NUMERIC(5,2) | NOT NULL, CHECK (protein >= 0) | Protein content in grams (g) |
| `carbs` | NUMERIC(5,2) | NOT NULL, CHECK (carbs >= 0) | Carbohydrate content in grams (g) |
| `fat` | NUMERIC(5,2) | NOT NULL, CHECK (fat >= 0) | Total fat content in grams (g) |
| `vitamins` | JSONB | DEFAULT '{}' | Structured JSON storing vitamin values (e.g., Vitamin C mg) |
| `minerals` | JSONB | DEFAULT '{}' | Structured JSON storing mineral values (e.g., Iron, Calcium mg) |
| `created_at` | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Timestamp of creation |

### 4.2.4 Health Reports Table Design

The `health_reports` table archives uploaded clinical diagnostic reports and their parsed biomarker values.

**Table 4.4: Health Reports Table Design**

| Field | Data Type | Constraints | Description / Purpose |
| :--- | :--- | :--- | :--- |
| `id` | UUID | PRIMARY KEY, DEFAULT uuid_generate_v4() | Unique identifier for the medical report record |
| `user_id` | UUID | REFERENCES users(id) ON DELETE CASCADE | Foreign key associating report with user |
| `report_name` | VARCHAR(255) | NOT NULL | Title of the report (e.g., 'Annual Fasting Bloodwork') |
| `file_url` | TEXT | NOT NULL | Cloud Blob URL where the PDF/image document is archived |
| `parsed_data` | JSONB | DEFAULT '{}' | Structured JSON containing clinical markers (HbA1c, LDL, etc.) |
| `uploaded_at` | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Timestamp of document upload and parsing |

### 4.2.5 Chat Messages Table Design

The `chat_messages` table maintains conversation transcripts between users and the AI Dietitian assistant.

**Table 4.5: Chat Messages Table Design**

| Field | Data Type | Constraints | Description / Purpose |
| :--- | :--- | :--- | :--- |
| `id` | UUID | PRIMARY KEY, DEFAULT uuid_generate_v4() | Unique identifier for the message |
| `user_id` | UUID | REFERENCES users(id) ON DELETE CASCADE | Foreign key linking message to user |
| `role` | VARCHAR(20) | NOT NULL, CHECK (role IN ('user', 'assistant', 'system')) | Originating role of the message |
| `content` | TEXT | NOT NULL | Text content of the dialogue or recommendation |
| `created_at` | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Message timestamp |

### 4.2.6 Daily Summaries Table Design

The `daily_summaries` table stores pre-aggregated daily totals for each user to enable instant chart rendering without requiring heavy live database joins.

**Table 4.6: Daily Summaries Table Design**

| Field | Data Type | Constraints | Description / Purpose |
| :--- | :--- | :--- | :--- |
| `id` | UUID | PRIMARY KEY, DEFAULT uuid_generate_v4() | Unique identifier for daily summary row |
| `user_id` | UUID | REFERENCES users(id) ON DELETE CASCADE | Foreign key linking aggregate to user |
| `date` | DATE | NOT NULL | Calendar date of summary |
| `total_calories` | INT | NOT NULL, CHECK (total_calories >= 0) | Aggregated calories consumed on that date |
| `total_protein` | NUMERIC(6,2) | NOT NULL, CHECK (total_protein >= 0) | Aggregated protein in grams (g) |
| `total_carbs` | NUMERIC(6,2) | NOT NULL, CHECK (total_carbs >= 0) | Aggregated carbohydrates in grams (g) |
| `total_fat` | NUMERIC(6,2) | NOT NULL, CHECK (total_fat >= 0) | Aggregated fats in grams (g) |

*Unique Constraint: `UNIQUE(user_id, date)` ensures only one summary record per user per calendar day.*

### 4.2.7 Data Integrity and Constraints

* **Primary & Foreign Key Integrity**: All tables utilize non-sequential UUIDv4 primary keys to prevent enumeration attacks. Cascade deletions (`ON DELETE CASCADE`) maintain relational integrity when user profiles are pruned.
* **Positive Numeric Range Validation**: Database check constraints enforce non-negative values for all caloric and macronutrient measurements (`CHECK (calories >= 0)`).
* **Strict Uniqueness Constraints**: User email addresses and daily summary dates (`user_id, date`) enforce database-level uniqueness to eliminate race conditions.
* **Vector Dimension Conformance**: The `profile_embedding` column strictly enforces a 1536-dimensional float vector matching the output dimensionality of modern text embedding models.
* **Decoupled API Transaction Boundaries**: Client mobile interfaces cannot execute raw SQL queries; all data manipulation operations occur through validated Express.js controllers utilizing parameterized SQL bindings to eliminate SQL injection vulnerabilities.

---

## 4.3 Procedural Design

Procedural design details the behavioral models, operational sequence flows, and system interactions across the MealMentor AI platform.

### 4.3.1 Use Case Diagram

The use case diagram illustrates the functional interactions between the primary human actor (**Registered User / Patient**) and the secondary cloud intelligence actor (**Cloud Multimodal AI Engine**).

![Figure 4.1: UML Use Case Diagram for MealMentor AI System](diagrams/fig_4_1_use_case_diagram.png)

### 4.3.2 Activity Diagram

The activity flow maps the operational sequence executed when a user snaps a food photograph for automatic nutritional analysis and logging. The workflow begins at application startup, navigates to the camera scanner, transmits image streams to the backend, calls multimodal foundation models, provides user verification of detected portions, commits the meal transaction, and recalculates daily caloric totals.

![Figure 4.2: Activity Diagram for AI Food Logging & Nutritional Analysis](diagrams/fig_4_2_activity_diagram.png)

### 4.3.3 Sequence Diagram

The sequence diagram documents the exact chronological order of asynchronous messages exchanged between the mobile frontend, Express REST backend, cloud object storage, multimodal AI inference engine, and PostgreSQL database during an image-based meal logging operation.

![Figure 4.3: Sequence Diagram of Food Logging & AI Nutritional Analysis](diagrams/fig_4_3_sequence_diagram.png)

### 4.3.4 Entity Relationship Diagram (ERD)

The Entity Relationship Diagram models the normalized relational schema of MealMentor AI. One user maintains multiple meals, each meal breaks down into multiple granular nutrition entries, and users maintain multiple clinical health reports, chat messages, and daily summary rows.

![Figure 4.4: Entity Relationship Diagram](diagrams/fig_4_4_erd_diagram.png)

---

## 4.4 User Interface Design

The MealMentor AI mobile application is designed according to modern, organic UI design principles—featuring tactile squircle cards, glassmorphic frosted containers, high-contrast readable typography, and vibrant progress rings.

**Table 4.7: MealMentor AI User Interface Screens**

| Screen Name | Key UI Components | Purpose & Interaction Flow |
| :--- | :--- | :--- |
| **Splash / Welcome Screen** | Animated logo, branding tagline, "Get Started" & "Sign In" action buttons | Introduces the application, verifies existing JWT tokens in device storage, and directs user accordingly. |
| **Authentication Screen** | Dual-tab switch (Login / Sign Up), email/password input fields, validation hints | Collects credentials, securely transmits to `/api/auth`, and stores JWT in local secure storage. |
| **Health Profile Onboarding** | Interactive sliders for height/weight, goal selector chips, multi-select allergy cards | Gathers biometric baseline, dietary preferences, and medical conditions to calculate baseline BMR/TDEE. |
| **Dashboard Screen** | Radial circular SVG calorie budget ring, macro progress bars, quick-action action bar | Displays live remaining calories, protein/carb/fat splits, recent meal cards, and daily water tracking. |
| **Camera & Food Scanner** | Full-screen camera viewfinder, grid alignment guides, flash toggle, gallery picker | Allows one-tap capture of meals or selection from gallery for visual AI nutritional scanning. |
| **Meal Breakdown & Confirmation** | Detected dish card list, editable portion counters (grams/katoris), macro badges | Allows user to review and fine-tune AI-detected portions before saving to the nutritional journal. |
| **AI Dietitian Chat Screen** | Chat bubble interface, typing indicators, suggested quick prompts ("Suggest high-protein snack") | Provides interactive conversational dietary consultations personalized with live calorie deficits and lab markers. |
| **Health Reports Uploader** | Drag-and-drop document upload card, PDF preview viewer, extracted biomarker list | Ingests blood test PDFs/images and renders extracted clinical lab values (fasting glucose, HbA1c, lipid profile). |
| **Analytics & Trends Screen** | Multi-point SVG line graphs, weekly radar nutrient charts, macronutrient ratio breakdowns | Visualizes nutritional adherence trends across 7-day, 30-day, and monthly timeframes. |

---

## 4.5 Security Issues

Because MealMentor AI processes personal health data, daily lifestyle habits, and clinical laboratory reports, robust multi-layer security mechanisms are incorporated into the system design:

* **Authentication & Token Lifecycle Management**: Stateless JSON Web Tokens (JWT) are signed with high-entropy 256-bit secrets. Tokens are transmitted exclusively through `Bearer` authorization headers and stored client-side in encrypted local storage (`AsyncStorage`).
* **Cryptographic Password Protection**: User passwords are never stored in plaintext. Passwords undergo irreversible salted cryptographic hashing using Bcrypt with a work factor of 10 prior to database insertion.
* **Clinical Health Data Confidentiality**: Medical lab reports and parsed biomarker values are isolated per user UUID. All storage access is governed by strict authorization middleware ensuring users can only read and write their own records.
* **Encrypted Cloud Object Storage**: Food photographs and medical documents are stored in private Azure Blob containers. Public access is disabled, and media assets are accessed via temporary Shared Access Signature (SAS) tokens with automatic time expiration.
* **AI Prompt Injection Defense & Input Sanitization**: All user-supplied text inputs are sanitized, stripped of executable tokens, and strictly delimited before interpolation into LLM system prompts, preventing prompt hijacking or hallucination induction.
* **API Rate Limiting & Protection**: Express rate-limiting middleware (`express-rate-limit`) throttles incoming API requests per IP address to safeguard expensive multimodal vision endpoints against denial-of-service abuse.

---

## 4.6 Test Cases Design

Comprehensive test cases are designed to validate core system functionality, API reliability, visual recognition accuracy, and error resilience against requirements.

**Table 4.8: MealMentor AI Test Cases Design**

| Test Case ID | Test Scenario | Test Steps / Input Conditions | Expected Result |
| :--- | :--- | :--- | :--- |
| **TC01** | User Registration Validation | Enter invalid email format and short password (<6 chars) | Validation errors returned; registration blocked with descriptive client-side messages. |
| **TC02** | User Authentication Flow | Submit valid registered email and password credentials | HTTP 200 OK returned with valid JWT payload; client stores token and routes to Dashboard. |
| **TC03** | Health Baseline Setup | Input height (175 cm), weight (70 kg), age (25), activity level | Backend computes exact BMR and TDEE, persisting targets and health conditions to database. |
| **TC04** | Food Photo Upload & Vision Scan | Upload clear photograph of Indian thali (Paneer Butter Masala, Roti, Dal) | System accurately detects food components, portion estimates in grams, and returns structured JSON macros in <3.5s. |
| **TC05** | Meal Logging & Daily Summary Rollup | Confirm detected meal portions and tap "Save to Journal" | Meal record stored in `meals`, food items saved in `nutrition_entries`, and `daily_summaries` table auto-updated. |
| **TC06** | Real-Time Calorie Budget Update | Inspect dashboard progress rings after logging a 650 kcal lunch | Calorie budget ring dynamically recalculates remaining calories and macro bars adjust instantly. |
| **TC07** | Medical Lab Report PDF OCR | Upload blood test PDF containing fasting glucose (110 mg/dL) and HbA1c (6.2%) | OCR pipeline extracts clinical markers into structured JSON and populates user health markers. |
| **TC08** | Context-Aware AI Dietitian Chat | Ask "What should I eat for dinner tonight?" | AI Dietitian checks remaining calories and pre-diabetic marker, recommending a low-glycemic, high-protein dinner. |
| **TC09** | Unsupported File Format Handling | Attempt to upload `.exe` or corrupt file instead of image/PDF | Backend rejects upload with HTTP 400 Bad Request; friendly alert displayed on mobile screen. |
| **TC10** | Offline / Network Disconnection | Attempt food image scanning with mobile device in Airplane Mode | Application alerts user of network failure gracefully without crashing, preserving local cached views. |

---
