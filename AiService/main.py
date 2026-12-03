import uvicorn
import os
import io
import json
import tempfile
from fastapi import FastAPI,HTTPException,UploadFile,File
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from dotenv import load_dotenv
from typing import Optional
import ollama
import whisper
from pydub import AudioSegment 
from typing import List  # type: ignore[reportMissingImports]

load_dotenv()

AI_SERVICE_PORT = int(os.getenv("AI_SERVICE_PORT", 8000))
OLLAMA_MODEL = "llama3.2:1b"

# Create FastAPI application
app = FastAPI(
    title="AI Service",
    description="AI Service API",
    version="1.0.0"
)

# CORS configuration
origins = [
    "http://localhost:5173",
    "http://localhost:3000"
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Load Whisper model
WHISPER_MODEL = None

try:
    print("Loading Whisper model...")
    WHISPER_MODEL = whisper.load_model("base.en")
    print("Whisper model loaded successfully.")

except Exception as e:
    print(f"Error loading Whisper model: {e}")


# Request model
class QuestionRequest(BaseModel):
    role: str = "MERN STACK DEVELOPER"
    level: str = "JUNIOR"
    count: int = 5
    interview_type: str = "coding-mix"


# Response model
class QuestionResponse(BaseModel):
    questions: List[str]
    model_used: str

class EvaluationRequest(BaseModel):
    question: str
    question_type: str
 
    role: str
    level: str
    user_answer:Optional[str]=None

    user_code: Optional[str] = None


class EvaluationResponse(BaseModel):
    technicalScore:int
    confidenceScore:int
    aiFeedback:str
    idealAnswer:str






# Home API
@app.get("/")
async def root():
    return {
        "message": "AI Service is running.",
        "ollama_model": OLLAMA_MODEL,
        "whisper_loaded": WHISPER_MODEL is not None
    }


@app.post("/generate-questions", response_model=QuestionResponse)
def generate_questions(request: QuestionRequest):

    try:
        # Step 1: Calculate question distribution
        if request.interview_type == "coding-mix":

            coding_count = int(request.count * 0.6)
            oral_count = request.count - coding_count

            instruction = (
                f"The first {coding_count} questions must be coding "
                f"questions and the remaining {oral_count} questions "
                f"must be oral conceptual questions."
            )

        else:
            instruction = (
                "All questions must be conceptual oral questions. "
                "Do not generate coding or implementation challenges."
            )

        # Step 2: Define system prompt
        system_prompt = (
            "You are a professional technical interviewer. "
            "Generate interview questions based on the candidate's "
            "role and experience level. "
            "Generate exactly the requested number of questions. "
            "Output exactly one question per line. "
            "Do not include explanations or additional text."
        )

        # Step 3: Define user prompt
        user_prompt = (
            f"Generate exactly {request.count} unique interview "
            f"questions for a {request.level} level {request.role}. "
            f"Interview type: {request.interview_type}. "
            f"{instruction}"
        )

        # Step 4: Generate questions using Ollama
        response = ollama.generate(
            model=OLLAMA_MODEL,
            prompt=user_prompt,
            system=system_prompt,
            options={
                "temperature": 0.6
            }
        )

        # Step 5: Extract generated text
        raw_text = response["response"].strip()

        # Step 6: Convert text into a list of questions
        questions = [
            q.strip()
            for q in raw_text.splitlines()
            if q.strip()
        ]
        print("\n========== GENERATED INTERVIEW QUESTIONS ==========")
        for index, question in enumerate(questions[:request.count], start=1):
                print(f"{index}. {question}")
        print(f"\nModel Used: {OLLAMA_MODEL}")
        print("===================================================\n")
        return QuestionResponse(
            questions=questions[:request.count],
            model_used=OLLAMA_MODEL  
)
    except Exception as e:
         raise HTTPException(
                status_code=500,
                detail=str(e)
            )
 
   



@app.post("/transcribe-audio")
async def transcribe_audio(file:UploadFile=File(...)):
    try:
        audio_bytes = await file.read()
        audio_in_memeory=io.BytesIO(audio_bytes)
        audio_segment=AudioSegment.from_file(audio_in_memeory)
        with tempfile.NamedTemporaryFile(delete=False, suffix=".wav") as temp:
            temp_audio_path=temp.name
            audio_segment.export(temp_audio_path, format="mp3")
        if not WHISPER_MODEL:
            raise HTTPException(status_code=503,detail="Whisper Model is not loaded")
        result = WHISPER_MODEL.transcribe(temp_audio_path)
        os.remove(temp_audio_path)
        return {"transcription": result["text"].strip()}
    except Exception as e:
        if 'temp_audio_path' in locals() and os.path.exists(temp_audio_path):
            os.remove(temp_audio_path)
        raise HTTPException(status_code=500,detail=str(e))

        





@app.post("/evaluate-answer", response_model=EvaluationResponse)
def evaluate_answer(request: EvaluationRequest):

    try:
        # Step 1: System prompt
        system_prompt = """
        You are a professional technical interviewer.

        Evaluate the candidate's answer based on:
        - Interview question
        - Question type
        - Job role
        - Experience level
        - Expected answer

        Evaluate the candidate fairly.

        Provide:
        1. technicalScore: A score between 0 and 10.
        2. confidenceScore: An estimated confidence score between 0 and 10.
        3. aiFeedback: Constructive feedback about the candidate's answer.
        4. idealAnswer: A correct and clear ideal answer.

        Return ONLY valid JSON using exactly these keys:
        {
            "technicalScore": 0,
            "confidenceScore": 0,
            "aiFeedback": "Feedback here",
            "idealAnswer": "Ideal answer here"
        }

        Do not include Markdown or additional text.
        """

        # Step 2: User prompt
        user_prompt = (
    f"Question: {request.question}\n"
    f"Question Type: {request.question_type}\n"
    f"Role: {request.role}\n"
    f"Level: {request.level}\n"
    f"Candidate's Answer: {request.user_answer or 'No answer provided'}\n"
        )

        if request.user_code:
            user_prompt += (
                f"Candidate's Code:\n{request.user_code}\n"
            )

        # Step 3: Generate evaluation using Ollama
        response = ollama.generate(
            model=OLLAMA_MODEL,
            prompt=user_prompt,
            system=system_prompt,
            format="json",
            options={
                "temperature": 0.2
            }
        )

        # Step 4: Extract generated response
        raw_text = response["response"].strip()

        print("\n========== AI EVALUATION RESPONSE ==========")
        print(raw_text)
        print("============================================\n")

        # Step 5: Parse JSON response
        evaluation_data = json.loads(raw_text)

        # Step 6: Validate scores
        technical_score = float(
            evaluation_data["technicalScore"]
        )

        confidence_score = float(
            evaluation_data["confidenceScore"]
        )

        if not (0 <= technical_score <= 10):
            raise ValueError("Technical score must be between 0 and 10")

        if not (0 <= confidence_score <= 10):
            raise ValueError("Confidence score must be between 0 and 10")

        # Step 7: Create response
        result = EvaluationResponse(
            technicalScore=technical_score,
            confidenceScore=confidence_score,
            aiFeedback=evaluation_data["aiFeedback"],
            idealAnswer=evaluation_data["idealAnswer"]
        )

        # Step 8: Return evaluation
        print("Evaluation completed successfully.")

        return result

    except json.JSONDecodeError:
        raise HTTPException(
            status_code=500,
            detail="Ollama returned an invalid JSON response."
        )

    except ValueError as e:
        raise HTTPException(
            status_code=500,
            detail=str(e)
        )

    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Evaluation failed: {str(e)}"
        )


# Run server
if __name__ == "__main__":
    uvicorn.run(
        app,
        host="0.0.0.0",
        port=AI_SERVICE_PORT
    )
