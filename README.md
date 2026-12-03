# 🚀 TechMock AI Interviewer – AI-Powered Technical Interview Platform

An AI-powered full-stack technical interview simulator designed to help developers prepare for real-world technical interviews. Practice conceptual questions through voice responses and solve coding challenges directly in the browser, with instant AI-driven evaluation and personalized feedback.

---

## 📌 Project Overview

IntelliInterview simulates a real technical interview environment by combining AI-generated questions, speech-to-text transcription, coding assessments, and automated answer evaluation.

The application follows a microservice architecture with three main components:

- **Frontend:** React application for interview configuration, answering questions, and viewing performance reports.
- **Backend:** Node.js and Express API for authentication, session management, and communication between services.
- **AI Microservice:** Python and FastAPI service for question generation, audio transcription, and AI-powered answer evaluation.

---

## ✨ Key Features

### 🎯 Customizable Interview Sessions
- Select technical roles such as MERN Stack, Python, and Data Science.
- Choose interview difficulty levels.
- Select oral, coding, or mixed interview types.
- Generate dynamic interview questions using AI.

### 🎙️ Voice-Based Answer Submission
- Record answers directly through the browser microphone.
- Process recorded audio using OpenAI Whisper.
- Convert spoken answers into text.
- Evaluate conceptual answers using AI.

### 💻 Interactive Coding Environment
- Integrated Monaco Code Editor.
- Solve programming challenges directly in the browser.
- Submit coding solutions for AI-powered evaluation.
- Receive technical feedback on submitted code.

### 🤖 AI-Powered Question Generation
- Dynamically generate interview questions using Ollama.
- Use the llama3.1 language model for question generation.
- Support different technical roles and difficulty levels.

### 🧠 Intelligent Answer Evaluation
- Evaluate conceptual answers and coding submissions.
- Analyze answer relevance, technical correctness, and code logic.
- Generate technical and confidence scores.
- Provide AI-generated feedback and ideal answers.

### 📊 Interview Analytics and Performance Reports
- View interview session history.
- Track overall interview scores.
- Analyze question-by-question performance.
- Compare submitted answers with ideal answers.
- Visualize performance using Chart.js.

### 🔐 Secure Authentication
- User registration and login.
- JWT-based authentication.
- Password hashing using bcryptjs.
- User-specific interview sessions.

---

## 🏗️ System Architecture

The application uses a three-layer architecture.

```text
                 USER
                  |
                  v
        +----------------------+
        |    React Frontend    |
        |       (Vite)         |
        +----------------------+
                  |
                  | REST API
                  v
        +----------------------+
        |   Node.js Backend    |
        |      Express.js      |
        +----------------------+
             |          |
             |          |
             v          v
       +-----------+  +------------------+
       | MongoDB   |  | Python AI Service|
       | Database  |  |    FastAPI       |
       +-----------+  +------------------+
                           |
                 +---------+----------+
                 |                    |
                 v                    v
            +---------+         +-------------+
            | Ollama  |         | OpenAI      |
            | llama 3.1  |         | Whisper     |
            +---------+         +-------------+
```

### Application Workflow

1. User registers or logs into the application.
2. User configures an interview by selecting a role, difficulty, and interview type.
3. Backend requests interview questions from the AI microservice.
4. AI service generates questions using Ollama and llama 3.1.
5. User answers questions through voice recording or the coding editor.
6. Backend forwards audio and code submissions to the AI service.
7. Whisper transcribes voice responses into text.
8. AI evaluates the submitted answers and generates scores and feedback.
9. Results are stored in MongoDB.
10. Frontend displays interview results and performance analytics.

---

## 🛠️ Technology Stack

### Frontend

| Technology | Purpose |
|---|---|
| React.js | User interface |
| Vite | Development and build tool |
| Redux Toolkit | State management |
| Tailwind CSS | UI styling |
| Monaco Editor | Online code editor |
| Chart.js | Performance visualization |
| React Router DOM | Application routing |

### Backend

| Technology | Purpose |
|---|---|
| Node.js | Backend runtime |
| Express.js | REST API development |
| MongoDB | Database |
| Mongoose | MongoDB object modeling |
| JWT | Authentication |
| bcryptjs | Password hashing |
| Socket.IO | Real-time communication |

### AI Microservice

| Technology | Purpose |
|---|---|
| Python | AI service development |
| FastAPI | AI microservice API |
| Ollama | Local LLM execution |
| llama 3.1 | Question generation |
| OpenAI Whisper | Speech-to-text transcription |
| PyDub | Audio processing |
| FFmpeg | Audio conversion and processing |

---

## 📂 Project Structure

```text
AI-Interview-Platform/
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── features/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── hooks/
│   │   └── App.jsx
│   ├── package.json
│   └── vite.config.js
│
├── backend/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── utils/
│   ├── server.js
│   └── package.json
│
├── AIService/
│   ├── main.py
│   ├── requirements.txt
│   └── [AI service modules]
│
├── .gitignore
├── README.md
└── start-all.bat
```

*Note: The structure above is a suggested overview. Adjust individual subfolders and filenames to match your actual project.*

---

## ⚙️ Installation and Setup

### 1. Prerequisites

Install the following software before running the application:

- Node.js and npm
- Python 3.9+
- MongoDB
- Ollama
- FFmpeg
- Git

### 2. Clone the Repository

```bash
git clone https://github.com/YOUR_USERNAME/AI-Interview-Platform.git

cd AI-Interview-Platform
```

### 3. Frontend Setup

```bash
cd frontend

npm install

npm run dev
```

The Vite development server will display the local frontend URL in the terminal.

### 4. Backend Setup

Open another terminal:

```bash
cd backend

npm install
```

Configure the backend environment variables and start the backend using the appropriate npm script defined in `package.json`.

For example:

```bash
npm run dev
```

### 5. AI Microservice Setup

Open another terminal:

```bash
cd AIService
```

Create a Python virtual environment:

```bash
python -m venv venv
```

Activate it on Windows:

```powershell
venv\Scripts\activate
```

Install Python dependencies:

```bash
pip install -r requirements.txt
```

Start the FastAPI service using the entry point configured in your project. For example, if the application instance is named `app` in `main.py`:

```bash
uvicorn main:app --reload
```

### 6. Ollama Setup

Install Ollama and download the model configured for your project.

For example:

```bash
ollama pull llama 3.1
```

Start Ollama and ensure the AI microservice can communicate with it.

### 7. Configure FFmpeg

Install FFmpeg and make sure its executable is available in your system PATH.

FFmpeg is used for audio processing and conversion.

---

## 🔑 Environment Configuration

Create the required `.env` files separately inside the frontend, backend, and AI service directories.

Typical configuration categories include:

**Backend**
- MongoDB connection string.
- JWT secret.
- AI service base URL.
- Backend port.

**Frontend**
- Backend API base URL.

**AI Microservice**
- Ollama model and service configuration.
- AI service host and port.
- Audio processing configuration.

Use `.env.example` files to document the actual variable names required by your code.

**Important:** Never commit actual `.env` files, API keys, JWT secrets, or database credentials to GitHub.

---

## 🔄 AI Evaluation Workflow

### Voice Answer Evaluation

```text
User Records Answer
        |
        v
Frontend Creates Audio Blob
        |
        v
Backend Receives Audio
        |
        v
Python AI Microservice
        |
        v
OpenAI Whisper Transcription
        |
        v
Transcribed Text
        |
        v
AI Answer Evaluation
        |
        v
Technical Score + Feedback
        |
        v
MongoDB
        |
        v
Frontend Displays Results
```

### Coding Answer Evaluation

```text
User Writes Code
       |
       v
Monaco Editor
       |
       v
Backend Receives Code
       |
       v
Python AI Microservice
       |
       v
AI Code Evaluation
       |
       v
Technical Feedback
       |
       v
Score + Ideal Answer
       |
       v
MongoDB
       |
       v
Performance Report
```

---

## 📈 Future Enhancements

- Add support for more programming languages.
- Implement automated code execution and test cases.
- Add real-time AI interview conversations.
- Introduce personalized learning recommendations.
- Add interview difficulty adaptation based on user performance.
- Support downloadable interview reports.
- Implement more detailed performance tracking.

---

## 🎯 Project Objectives

- Provide an interactive technical interview preparation environment.
- Demonstrate full-stack application development.
- Integrate AI and machine learning services into a practical application.
- Explore microservice architecture and REST API communication.
- Implement speech recognition and AI-based evaluation.
- Improve technical interview preparation through automated feedback.

---

## 👨‍💻 Author

**Jins Joseph**

Self-Taught MERN Stack Developer | MSc Computer Science

- GitHub: https://github.com/JinzJoseph
- LinkedIn: https://www.linkedin.com/in/jins-joseph-79291b22b/

---

## 📄 License

This project is intended for educational and portfolio purposes. Add a license file if you plan to distribute the project under a specific open-source license.

---

⭐ If you find this project interesting, consider giving the repository a star!



<img width="1366" height="601" alt="Screenshot (25)" src="https://github.com/user-attachments/assets/08cf5cc6-1f2a-4de3-8454-069cd874b03f" />



<img width="1366" height="601" alt="Screenshot (30)" src="https://github.com/user-attachments/assets/6d181ca9-e885-44d4-be3a-b29275bb7380" />
<img width="1366" height="599" alt="Screenshot (29)" src="https://github.com/user-attachments/assets/1da6775c-4105-4bcd-a337-35efb9b28f78" />
<img width="1366" height="604" alt="Screenshot (28)" src="https://github.com/user-attachments/assets/ffcfac92-c36c-451b-aa13-c427ea89c995" />
<img width="1366" height="590" alt="Screenshot (27)" src="https://github.com/user-attachments/assets/23ffc627-c13c-42c2-9a3d-0d27e98274f2" />
<img width="1366" height="594" alt="Screenshot (26)" src="https://github.com/user-attachments/assets/671a391e-4f31-478e-a489-cd03501ba9ed" />
