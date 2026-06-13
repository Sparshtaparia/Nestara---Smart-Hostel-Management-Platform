from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
import time
import os
import base64
import numpy as np
import cv2
from deepface import DeepFace
from dotenv import load_dotenv
from langchain_google_genai import ChatGoogleGenerativeAI
from langchain_core.prompts import PromptTemplate
from langchain_core.output_parsers import JsonOutputParser

load_dotenv()

app = FastAPI(title="Nestara AI Service", version="1.0")

# Setup LangChain LLM (Requires GOOGLE_API_KEY env var)
# We use gemini-2.5-flash for fast reasoning
try:
    model_name = os.getenv("GEMINI_MODEL", "gemini-2.5-flash")
    llm = ChatGoogleGenerativeAI(model=model_name, temperature=0.2)
except Exception as e:
    llm = None
    print(f"Warning: Could not initialize LLM. Ensure GOOGLE_API_KEY is set. Error: {e}")

class AnomalyRequest(BaseModel):
    user_id: str
    role: str
    endpoint: str
    method: str
    payload_size: int
    timestamp: float

class InsightRequest(BaseModel):
    block_id: str
    complaints: list
    timeframe: str

class ChatRequest(BaseModel):
    query: str
    role: str
    context: str

class FaceExtractRequest(BaseModel):
    image_base64: str

class FaceVerifyRequest(BaseModel):
    image_base64: str
    known_encodings: list # list of dicts: {"studentId": "id", "encoding": [float]}

@app.get("/")
def read_root():
    return {"message": "Nestara AI Service is running with LangChain"}

@app.post("/analyze-anomaly")
async def analyze_anomaly(req: AnomalyRequest):
    # LLM-based anomaly detection (Alternative to Isolation Forest for Hackathon Demo)
    if not llm:
        return {"is_anomalous": False, "score": 0.0, "reason": ["LLM not configured"]}
        
    prompt = PromptTemplate(
        template="""You are an AI Security Firewall for a zero-trust hostel management platform.
        Analyze the following incoming HTTP request for behavioral anomalies, scraping attempts, or privilege escalation.
        
        Request details:
        - User Role: {role}
        - Endpoint: {endpoint}
        - Method: {method}
        - Payload Size: {payload_size} bytes
        
        Rules:
        - Students should not access /admin endpoints.
        - Payload size over 10000 bytes for a GET request is highly suspicious.
        
        Respond ONLY with a JSON object containing:
        - is_anomalous: boolean
        - score: float (0.0 to 1.0)
        - reason: list of strings (empty if not anomalous)
        """,
        input_variables=["role", "endpoint", "method", "payload_size"]
    )
    
    chain = prompt | llm | JsonOutputParser()
    try:
        result = await chain.ainvoke({
            "role": req.role,
            "endpoint": req.endpoint,
            "method": req.method,
            "payload_size": req.payload_size
        })
        return result
    except Exception as e:
        return {"is_anomalous": False, "score": 0.0, "reason": [f"Analysis failed: {str(e)}"]}

@app.post("/generate-insights")
async def generate_insights(req: InsightRequest):
    """
    RAG/LLM Endpoint to generate insights from complaint data.
    Provides plain-language explanations (SHAP-style) for wardens.
    """
    if not llm:
        return {"insight": "AI insights unavailable.", "confidence": "Low"}
        
    prompt = PromptTemplate(
        template="""You are an AI Analytics engine for Nestara.
        Given the recent complaints for {block_id} over {timeframe}, generate ONE actionable, plain-language insight for the Warden.
        Identify patterns (e.g. '3x spike in plumbing issues').
        Keep it under 3 sentences. Be analytical.
        
        Complaints Data: {complaints}
        
        Format as JSON: {{"insight": "your insight text", "category": "Plumbing/Electrical/etc"}}
        """,
        input_variables=["block_id", "timeframe", "complaints"]
    )
    
    chain = prompt | llm | JsonOutputParser()
    try:
        result = await chain.ainvoke({
            "block_id": req.block_id,
            "timeframe": req.timeframe,
            "complaints": req.complaints
        })
        return result
    except Exception as e:
        return {"insight": f"Analysis failed: {str(e)}", "category": "Error"}

@app.post("/chat")
async def rbac_chat(req: ChatRequest):
    if not llm:
        return {"answer": "AI Service unavailable. Ensure GOOGLE_API_KEY is configured."}

    prompt = PromptTemplate(
        template="""You are the intelligent, professional AI assistant for Nestara.
        You are talking to a user with the role: {role}.
        
        You have been provided with the following JSON database context that this user is explicitly authorized to know:
        {context}
        
        User's question: {query}
        
        CRITICAL RULES:
        1. Answer the user's question USING ONLY the provided context.
        2. Do NOT provide generalized answers or hallucinate data. 
        3. If the answer cannot be determined from the provided context, you MUST say exactly: "I do not have the authorization or data to answer this question."
        4. Do NOT mention that you are reading from JSON or context. Speak naturally as an assistant who inherently knows these things.
        
        Respond with ONLY a JSON object: {{"answer": "your plain text response here"}}
        """,
        input_variables=["role", "context", "query"]
    )

    chain = prompt | llm | JsonOutputParser()
    try:
        result = await chain.ainvoke({
            "role": req.role,
            "context": req.context,
            "query": req.query
        })
        return result
    except Exception as e:
        return {"answer": "I am currently unable to process your request."}

@app.post("/extract-face")
async def extract_face(req: FaceExtractRequest):
    try:
        # Decode base64
        b64_str = req.image_base64.split(",")[1] if "," in req.image_base64 else req.image_base64
        img_data = base64.b64decode(b64_str)
        nparr = np.frombuffer(img_data, np.uint8)
        img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
        
        # Extract features (use Facenet, which returns 128D)
        result = DeepFace.represent(img, model_name="Facenet", enforce_detection=True)
        if len(result) > 0:
            embedding = result[0]["embedding"]
            return {"encoding": embedding}
        return {"error": "No face detected"}
    except Exception as e:
        return {"error": str(e)}

@app.post("/verify-face")
async def verify_face(req: FaceVerifyRequest):
    try:
        b64_str = req.image_base64.split(",")[1] if "," in req.image_base64 else req.image_base64
        img_data = base64.b64decode(b64_str)
        nparr = np.frombuffer(img_data, np.uint8)
        img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
        
        result = DeepFace.represent(img, model_name="Facenet", enforce_detection=True)
        if len(result) == 0:
            return {"match": False, "error": "No face detected in camera"}
        
        target_embedding = np.array(result[0]["embedding"])
        
        best_match = None
        best_distance = float('inf')
        threshold = 10.0 # Facenet Euclidean L2 threshold
        
        for known in req.known_encodings:
            db_emb = np.array(known["encoding"])
            distance = np.linalg.norm(target_embedding - db_emb)
            if distance < best_distance:
                best_distance = distance
                best_match = known["studentId"]
                
        if best_match and best_distance < threshold:
            return {"match": True, "studentId": best_match, "distance": float(best_distance)}
        else:
            return {"match": False, "error": "No matching student found"}
    except Exception as e:
        return {"match": False, "error": str(e)}
