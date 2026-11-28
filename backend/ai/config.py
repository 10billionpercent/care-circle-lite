import os

from dotenv import load_dotenv
from groq import Groq

load_dotenv()

GROQ_API_KEY = os.getenv("GROQ_API_KEY")

MODELS = [
    model.strip()
    for model in os.getenv(
        "GROQ_MODELS",
        "openai/gpt-oss-20b,qwen/qwen3.8-27b,openai/gpt-oss-120b",
    ).split(",")
    if model.strip()
]

MODEL = MODELS[0]
print("Loaded models:", MODELS)

client = Groq(api_key=GROQ_API_KEY)