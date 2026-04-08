from flask import Flask, request, jsonify
from flask_cors import CORS
from openai import OpenAI
import os
from dotenv import load_dotenv

load_dotenv()

app = Flask(__name__)
CORS(app)

client = OpenAI(
    api_key=os.getenv("GROQ_API_KEY"),
    base_url="https://api.groq.com/openai/v1"
)

@app.route("/simplify", methods=["POST"])
def simplify():
    data = request.json

    if not data or "text" not in data:
        return jsonify({"result": "No text provided"}), 400

    text = data["text"]

    prompt = f"""
    Simplify the following text for a dyslexic reader:
    - Use short sentences
    - Use simple, everyday words
    - Add bullet points where helpful
    - Convert into step-by-step format if possible
    - Avoid long paragraphs
    - Use active voice

    Text:
    {text}
    """

    try:
        response = client.chat.completions.create(
            model="llama-3.3-70b-versatile",
            messages=[{"role": "user", "content": prompt}],
            temperature=0.5,
            max_tokens=1024
        )

        result = response.choices[0].message.content
        return jsonify({"result": result})

    except Exception as e:
        print("FULL ERROR:", e)
        return jsonify({"result": str(e)}), 500


if __name__ == "__main__":
    app.run(debug=True)