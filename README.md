# 🌍 CivicPulse – AI-Powered Citizen Engagement Platform

**Making Cities Smarter, One Report at a Time.**

CivicPulse is an interactive citizen engagement and accountability platform designed to bridge the gap between citizens and local authorities. It empowers people to report civic problems, track complaint progress, and actively participate in improving their communities.

Powered by **Google Gemini AI**, CivicPulse helps classify civic issues, prioritize complaints, and provide intelligent assistance to citizens.

---

## 🚀 Key Features

- 📝 **Report Civic Issues:** Easily report problems such as potholes, garbage, waterlogging, sanitation, and other public infrastructure issues.
- 🤖 **AI-Powered Assistance:** Google Gemini AI helps classify issues and provides intelligent civic assistance through Navi, the AI assistant.
- 📍 **Location-Based Reporting:** Supports location-aware civic issue reporting.
- ⏳ **SLA Tracking:** Automated Service Level Agreement tracking to monitor complaint resolution timelines.
- 🗳️ **Community Voting:** Citizens can vote on reported issues to highlight the most important problems.
- 💬 **Comments & Discussions:** Users can discuss reported issues and share updates.
- 📊 **Ward-Based Analytics:** Custom ward heatmaps and civic issue insights help visualize problem areas.
- 🏆 **Civic Karma Points:** Encourages active citizen participation through a community engagement points system.
- 🔐 **User Authentication:** Secure user account management and password hashing.
- 📸 **Media Attachments:** Supports image and voice attachments for better issue reporting.

---

## 🛠️ Tech Stack

### Frontend
- React.js
- Vite
- TypeScript
- Tailwind CSS
- Lucide React

### Backend
- Node.js
- Express.js
- TypeScript

### Database
- MongoDB

### AI Integration
- Google Gemini AI

### Other Tools
- Firebase
- Git & GitHub
- Google Maps API (optional)

---

## 📂 Project Structure

```text
CivicPulse/
│
├── client/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── types/
│   │   └── ...
│   ├── public/
│   └── vite.config.ts
│
├── server/
│   └── server.ts
│
├── package.json
├── package-lock.json
├── .env
├── .gitignore
└── README.md
```

---

## ⚙️ Installation & Setup

Follow these steps to run CivicPulse locally.

### 1. Clone the Repository

```bash
git clone https://github.com/Architkumarrr/CivicPulse.git
```

### 2. Navigate to Project Directory

```bash
cd CivicPulse
```

### 3. Install Dependencies

```bash
npm install
```

### 4. Configure Environment Variables

Create a `.env` file in the root directory and add the required configuration:

```env
# MongoDB Configuration
MONGODB_URI=your_mongodb_connection_string
MONGODB_DB_NAME=civicpulse

# Gemini AI Configuration
GEMINI_API_KEY=your_gemini_api_key

# Firebase Configuration
VITE_FIREBASE_API_KEY=your_firebase_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_firebase_auth_domain
VITE_FIREBASE_PROJECT_ID=your_firebase_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_firebase_storage_bucket
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
VITE_FIREBASE_APP_ID=your_firebase_app_id

# Admin Configuration
VITE_ADMIN_EMAILS=your_admin_email

# Optional Google Maps API
VITE_GOOGLE_MAPS_API_KEY=your_google_maps_api_key
```

**Important:** Replace the placeholder values with your actual credentials. Never upload your `.env` file or API keys to GitHub.

### 5. Start the Development Server

```bash
npm run dev
```

The application will start locally. Open the URL displayed in your terminal.

### 6. Build for Production

```bash
npm run build
```

### 7. Start Production Server

```bash
npm start
```

---

## 🎯 Project Objectives

- Encourage active citizen participation in urban development.
- Make civic complaint reporting simple and accessible.
- Improve transparency and accountability in public services.
- Use AI to make issue classification and prioritization smarter.
- Help authorities identify and address critical civic problems.
- Promote community-driven development through collaboration.

---

## 🌟 Why CivicPulse?

Traditional civic complaint systems often lack transparency, accessibility, and effective communication between citizens and authorities.

CivicPulse aims to solve these challenges by combining modern web technologies, artificial intelligence, and community engagement into one unified platform.

It creates an ecosystem where citizens can raise their voices, track issues, and contribute towards cleaner, safer, and smarter cities.

---

## 🔮 Future Enhancements

- Real-time notifications for complaint updates.
- Integration with official government grievance portals.
- Advanced AI-powered complaint analysis.
- More detailed city-wide analytics and dashboards.
- Improved mobile application experience.
- Multilingual support for better accessibility.

---

## 👨‍💻 Developer

**Archit Kumar**

GitHub: [@Architkumarrr](https://github.com/Architkumarrr)

Project Repository: [CivicPulse](https://github.com/Architkumarrr/CivicPulse)

---

## 📜 License

This project is developed for educational and practical purposes. Licensing terms can be added as the project evolves.

---

### 💙 CivicPulse – Your Voice, Your City, Your Impact!
