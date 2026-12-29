# MealMentor AI - Presentation & Viva Script (Hinglish)
**Project Title:** MealMentor AI: Personalized Nutrition Analysis and Diet Recommendation Mobile Application  
**Learner:** Irfan Pathan (SAP ID: 53013240006)  
**Class:** TYBSCIT • Semester V  
**Institution:** Usha Pravin Gandhi College of Arts, Science & Commerce  
**Project Guide:** Dr. Prashant Chaudhary  
**Academic Year:** 2024–2025  

---

## Part 1: Slide-by-Slide Speaking Script

### Slide 1: Title Slide (Introduction)
> *"Good morning teachers and respected guide Dr. Prashant Chaudhary sir.*  
> *Mera naam **Irfan Pathan** hai, SAP ID **53013240006**, from **TYBSCIT Semester V**, Usha Pravin Gandhi College.*  
> *Aaj main apna field project present karne ja raha hoon jiska title hai: **'MealMentor AI: Personalized Nutrition Analysis and Diet Recommendation Mobile Application'**."*

---

### Slide 2: Table of Contents (Index)
> *"Teachers, yeh hamari presentation ka Index hai.*  
> *Main start karunga project ke Background aur Problem Statement se, uske baad hum Technologies, Requirements, aur hamari Timeline (Gantt Chart) dekhenge.*  
> *Uske baad main core Architectural Diagrams (ER, DFD, Use Case, Sequence) explain karunga, aur end mein hamare **Frontend Test Cases** aur **Live Mobile App ka Demo** dikhaunga."*

---

### Slide 3: Introduction & Background
> *"Sabse pehle aate hain project ke background par.*  
> *India mein aajkal lifestyle diseases jaise Diabetes aur Obesity bohot tezi se badh rahi hain.*  
> *Log diet track karna chahte hain, lekin traditional apps mein har cheez manually type karke enter karni padti hai, jisse log 1-2 hafte mein app use karna chhod dete hain.*  
> *Doosri sabse badi problem yeh hai ki existing global apps Indian dishes (jaise roti, sabzi, dal) ko theek se identify nahi karte.*  
> *MealMentor AI isi problem ko solve karta hai — user ko bas apne khane ki ek photo leni hai, aur app computer vision ki madad se instant calories aur nutrition calculate kar deta hai."*

---

### Slide 4: Problem Statement
> *"Hamara Problem Statement teen main challenges par based hai:*  
> *1. **Manual Logging ka issue:** Haath se har dish ka portion type karna boring aur inaccurate hota hai (lagbhag 40% error hota hai).*  
> *2. **Indian Cuisine ka lack:** Indian dishes mixed hoti hain, jinka data foreign apps mein nahi milta.*  
> *3. **Personalization ki kami:** Normal apps sirf numbers dikhate hain, koi real-time personalized guidance nahi dete.*  
> *MealMentor AI in sabhi gaps ko fill karta hai."*

---

### Slide 5: Survey of Technology Used
> *"Is application ko banane ke liye humne modern aur reliable tech-stack choose kiya hai:*  
> * **Frontend:** **React Native aur Expo 54** use kiya hai taaki single codebase se Android aur iOS dono par smooth native experience mile.*  
> * **Authentication:** **Firebase Authentication** with **RFC 7636 PKCE Google OAuth 2.0**, jo mobile ke liye sabse secure login standard hai.*  
> * **Database:** **Cloud Firestore** real-time NoSQL database.*  
> * **Nutrition Standard:** **IFCT (Indian Food Composition Tables)** database reference."*

---

### Slide 6: System Requirements (Functional)
> *"System ke key functional requirements yeh hain:*  
> * Camera se meal photo capture aur instant compression.*  
> * Indian dishes ka automated detection aur itemization.*  
> * Real-time Calories, Protein, Carbs aur Fats ka accurate breakdown.*  
> * User ke age, height, weight ke hisaab se **Mifflin-St Jeor formula** se BMR aur daily target set karna.*  
> * Daily meal logs ko history journal mein save karna.*  
> * 1-Tap Google login aur email OTP verification."*

---

### Slide 7: Project Timeline (Gantt Chart)
*(See Part 2 below for the full deep-dive explanation)*

---

### Slide 8: Basic Architectural Modules
> *"Frontend architecture ko humne independent aur modular banaya hai:*  
> * **Authentication Module:** Google Sign-In aur 6-digit Email OTP handling.*  
> * **Vision Scanner Module:** Camera viewfinder, flash toggle aur photo compression.*  
> * **Dashboard Module:** Daily calorie ring aur macro progress bars ka visual display.*  
> * **Onboarding Module:** Step-by-step user profile aur health goal selection.*  
> * **Navigation Module:** Bottom tabs (Home, Scan, Logs, Chat, Profile) ke beech smooth routing bina kisi screen lag ke."*

---

### Slide 9: Entity Relationship (ER) Diagram
*(See Part 3 below for the simple diagram explanation)*

---

### Slide 10: Data Flow Diagram (DFD Level 2)
*(See Part 3 below for the simple diagram explanation)*

---

### Slide 11: UML Use Case Diagram
*(See Part 3 below for the simple diagram explanation)*

---

### Slide 12: UML Sequence Diagram
> *"Sequence Diagram basically dikhata hai ki jab user photo leta hai toh time ke sath request kaise travel karti hai:*  
> *1. User camera se photo click karta hai.*  
> *2. Mobile app us photo ko Base64 format mein compress karke backend ko bhejta hai.*  
> *3. AI engine dishes ko identify karke JSON data return karta hai.*  
> *4. Nutrition engine calories calculate karta hai aur Firestore database mein meal save ho jata hai.*  
> *5. Frontend par user ke dashboard rings instantly update ho jate hain."*

---

### Slide 13: Frontend & Google OAuth Test Cases
> *"Teachers, as of now Semester V ke scope mein humne **Frontend UI aur Authentication ko 100% complete aur test** kiya hai:*  
> * Humne **Google OAuth (TC-01)** test kiya, jisme native PKCE flow se securely token receive hota hai aur session create hota hai.*  
> * **Login aur Registration (TC-02 & TC-03)** par input validation aur 60-second OTP resend timer test kiya.*  
> * **7-Step Onboarding Questionnaire (TC-04)** aur **Bottom Navigation Tab switching (TC-05)** ko test kiya.*  
> * Hamare sabhi **7 frontend test cases successfully PASS** hue hain without any crashes."*

---

### Slide 14: Project Demo & Conclusion
> *"In conclusion, MealMentor AI ka mobile frontend fully responsive aur working state mein ready hai.*  
> *Ab main aapko iska **Live Mobile Demo** dikhana chahunga — jisme Google Sign-In, Onboarding flow, aur Dashboard UI active hain.*  
> *Thank you teachers, ab main aapke questions ke answers dene ke liye ready hoon."*

---

## Part 2: Gantt Chart Explanation (Phase 4 Month 2 Tak)

Jab **Slide 7** screen par ho, toh examiners ko yeh clearly explain karein:

```
                  CURRENT PROGRESS POINT (HUM YAHA PAR HAIN)
Phase 1: Research  ──────►  Phase 2: UML Design  ──────►  Phase 3: Setup  ──────►  Phase 4: Frontend (Month 2) [COMPLETED]
[Completed]                 [Completed]                   [Completed]              [Fully Tested & Verified]
```

### Word-to-Word Script:
> *"Teachers, Slide 7 par hamara **Project Timeline aur Gantt Chart** hai.*  
> *Humne apne project ko **Agile methodology** ke under 7 phases mein divide kiya hai.*  
>  
> *Hamare current Semester V ke timeline ke hisaab se, **humne Phase 4 ke Month 2 tak ka entire milestone successfully complete kar liya hai**.*  
>  
> *Aap chart mein dekh sakte hain:*  
> * **Phase 1 (Month 1) [Completed]:** *Humne Literature Survey kiya, existing apps ki limitations study ki, aur core Functional Requirements finalize kiye.*  
> * **Phase 2 (Month 2) [Completed]:** *Humne complete System Design aur UML diagrams banaye — jaise Use Case, Sequence, ER Diagram, aur DFD Level 2.*  
> * **Phase 3 (Month 3) [Completed]:** *Humne cloud environment set kiya, Google Cloud Console par OAuth credentials generate kiye, aur Firebase initialize kiya.*  
> * **Phase 4, Month 1 & Month 2 (Current Status) [Completed]:** *Yeh phase humne exclusively **Frontend Mobile Engineering** ko dedicate kiya tha. Humne React Native aur Expo mein saare 5 main screens banaye, Onboarding wizard complete kiya, aur native Google OAuth 2.0 PKCE authentication ko integrate karke test kiya.*  
>  
> *Is tarah **Phase 4 Month 2 tak hamara client-side application fully functional aur ready hai**. Next semester ke phases mein hum core AI microservices aur cloud deployment integrate karenge."*

---

## Part 3: Teeno Diagrams Ka Simple Explanation

### 1. ER Diagram (Slide 9) — Simple Explanation
> **Ek Line Summary:** *"ER diagram yeh dikhata hai ki hamare database mein user ka data, meals, aur food items aapas mein kaise connected hain bina kisi data repetition ke."*

* **Aapko 4 tables (entities) batani hain:**
  1. **User Profile:** *"Isme user ki personal details rehti hain — jaise Name, Email, Age, Height, Weight, aur daily calorie target."*
  2. **Meal Record:** *"Yeh ek specific dining event hai — jaise 'Aaj subah 9 baje ka Breakfast'."*
  3. **Food Item:** *"Yeh hamara food dictionary hai — isme har Indian item (jaise Roti ya Dal) ke 100 gram mein kitni calories aur protein hoti hain, uska verified data hai."*
  4. **Nutrition Goal:** *"Isme daily targets store hote hain — jaise user ko din mein 2000 calories aur 60 gram protein lena hai."*

* **Relationship kaise explain karein:**
  * *"Ek **User** multiple meals log karta hai, toh **User aur Meal Record ke beech One-to-Many relationship** hai."*
  * *"Ek meal mein multiple items ho sakte hain (jaise Roti + Dal), aur ek item multiple meals mein aa sakta hai, isliye **Meal aur Food Item ke beech Many-to-Many relationship** hai (linked by junction table)."*

---

### 2. DFD Level 2 Diagram (Slide 10) — Simple Explanation
> **Ek Line Summary:** *"DFD Level 2 hamare Food Scanner subsystem ka internal zoom-in view hai — yeh dikhata hai ki photo lene se lekar calories save hone tak data kahan-kahan se pass hota hai."*

* **Step-by-step 5 process flow batayein:**
  1. **Process 2.1 (Image Ingestion):** *"User mobile camera se photo click karta hai. App us photo ko Base64 format mein compress karta hai taaki mobile internet data kam consume ho."*
  2. **Process 2.2 (AI Vision Inference):** *"Compressed image AI engine ko pass hoti hai, jo image ke visual features aur texture scan karta hai."*
  3. **Process 2.3 (Classification & Portions):** *"System identify karta hai ki plate mein kya-kya hai (e.g. '2 Rotis aur 1 bowl Dal') aur unka weight estimate karta hai."*
  4. **Process 2.4 (Nutrient Mapping):** *"System Data Store D2 (Indian Food Database) se match karke accurate calories, protein aur carbs calculate karta hai."*
  5. **Process 2.5 (Validation & Journaling):** *"Calculated calories ko user ke daily budget (Store D1) se compare karke final record Firestore database (Store D3) mein save kar diya jata hai."*

---

### 3. UML Use Case Diagram (Slide 11) — Simple Explanation
> **Ek Line Summary:** *"Use Case diagram yeh batata hai ki hamare system ke sath kaun-kaun interact karega (Actors) aur wo kya-kya actions perform kar sakte hain (Use Cases)."*

* **Actors kaun hain:**
  * **Primary Actor:** *"Registered Mobile User — jo app physically chalata hai."*
  * **Secondary Actor:** *"Google Cloud & Gemini AI — jo background mein authentication aur recognition provide karte hain."*

* **Main Actions (Use Cases):**
  * *"User app mein **Google ya Email se Login** kar sakta hai."*
  * *"User apne **Khane ki Photo Scan** kar sakta hai — jiske andar automatically **Calculate Nutrition** include hota hai."*
  * *"User **AI Diet Mentor se Chat** karke healthy meal suggestions pooch sakta hai."*
  * *"User **Daily Dashboard aur Meal History** dekh sakta hai."*
  * *"Aur har action **Authentication security boundary** ke andar protected rehta hai."*

---

## Part 4: Examiner Viva Q&A (Top 5 Expected Questions)

| Teacher ka Question | Aapka 10-Second Hinglish Answer |
| :--- | :--- |
| **1. "Aapne Google Login mein PKCE kyun use kiya?"** | *"Sir, mobile apps public clients hoti hain, unke andar client_secret securely hide nahi kiya ja sakta. PKCE (Proof Key for Code Exchange) ek dynamic code challenge create karta hai, jisse authorization code mobile par intercept hone se safe rehta hai."* |
| **2. "Aapka app foreign apps jaise MyFitnessPal se alag kaise hai?"** | *"Sir, foreign apps mein roti ya thali scan karne par accurate result nahi milta kyunki unka database Western food par based hai. Humne Indian Food Composition Tables (IFCT) use kiya hai jo authentic Indian dishes ke portion sizes aur calories support karta hai."* |
| **3. "Calorie target calculate karne ka formula kya hai?"** | *"Sir, hum **Mifflin-St Jeor equation** use karte hain, jo clinically gold-standard maani jaati hai. Yeh user ke gender, age, height, weight aur physical activity level ke hisaab se exact Basal Metabolic Rate (BMR) calculate karti hai."* |
| **4. "Abhi tak backend pura kyun nahi kiya?"** | *"Sir, hamare project schedule ke mutabik Semester V mein humne Phase 4 tak frontend UI, design system, navigation, onboarding, aur OAuth complete kiya hai. Next semester mein hum core AI microservices aur cloud deployment integrate karenge."* |
| **5. "React Native kyun choose kiya, native Android (Java/Kotlin) kyun nahi?"** | *"Sir, React Native aur Expo single codebase se iOS aur Android dono par 60 FPS performance deta hai. Isse development time kam hota hai aur dono platforms par consistent UI milta hai."* |
