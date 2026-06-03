// Replace this with your actual Google Gemini API key
const API_KEY = "AIzaSyDwzNUwoSXWt9d7VfKmNkFUyUoAu6Ulzko";
const MODEL_NAME = "gemini-3.1-flash-lite-preview"; 

let pastedImageData = null;
let pastedMimeType = null;

const inputField = document.getElementById("inputField");
const imagePreview = document.getElementById("imagePreview");
const resultDiv = document.getElementById("result");
const askBtn = document.getElementById("askBtn");

// 1. Listen for Ctrl+V paste events safely
document.addEventListener("paste", (event) => {
    const items = (event.clipboardData || window.clipboardData).items;
    
    for (let i = 0; i < items.length; i++) {
        const item = items[i];
        
        if (item.type.indexOf("image") !== -1) {
            const blob = item.getAsFile();
            const reader = new FileReader();
            
            reader.onload = (e) => {
                const dataUrl = e.target.result;
                imagePreview.src = dataUrl;
                imagePreview.style.display = "block";
                pastedMimeType = dataUrl.substring(dataUrl.indexOf(':') + 1, dataUrl.indexOf(';'));
                pastedImageData = dataUrl.split(',')[1];
            };
            reader.readAsDataURL(blob);
        }
    }
});

// Double-click the image to remove it manually
imagePreview.addEventListener("dblclick", () => {
    clearInputs();
});

// Helper function to clear the inputs
function clearInputs() {
    inputField.value = "";
    imagePreview.style.display = "none";
    imagePreview.src = "";
    pastedImageData = null;
    pastedMimeType = null;
}

// 2. Talk to the Gemini API
askBtn.addEventListener("click", async () => {
    const textQuestion = inputField.value.trim();
    
    if (!textQuestion && !pastedImageData) {
        resultDiv.textContent = "Please paste a question or an image first!";
        resultDiv.className = "loading";
        return;
    }

    resultDiv.textContent = "Thinking...";
    resultDiv.className = "loading";

    // const promptText = "You are a strict test solver. I will give you a question (as text, an image, or both). You must return ONLY the final correct answer. Do not include any explanations, steps, greetings, or extra words. Just the answer.\n\n" + textQuestion;
    const promptText = "You are a CS expert taking a quiz. Read the question carefully. First, write a brief 1-2 sentence logical explanation of why the correct option is right. Then, on a new line, output exactly 'FINAL_ANSWER: ' followed by the correct option letter or text.\n\n" + textQuestion;
    const parts =[{ text: promptText }];

    if (pastedImageData && pastedMimeType) {
        parts.push({
            inline_data: { mime_type: pastedMimeType, data: pastedImageData }
        });
    }

    try {
        const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL_NAME}:generateContent?key=${API_KEY}`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ contents:[{ parts: parts }] })
        });

        const data = await response.json();
        
        if (data.error) {
            resultDiv.textContent = "API Error: " + data.error.message;
            resultDiv.className = "";
            return;
        }

        // Extract and display the answer
        const fullText = data.candidates[0].content.parts[0].text;

        // Căutăm prefixul RASPUNS_FINAL: și luăm doar ce urmează după el
        if (fullText.includes("RASPUNS_FINAL:")) {
            const parts = fullText.split("RASPUNS_FINAL:");
            resultDiv.textContent = parts[parts.length - 1].trim();
        } else {
            // Fallback în cazul în care modelul nu respectă formatul
            resultDiv.textContent = fullText.trim();
        }

        resultDiv.className = "";

        // SUCCESS! Now automatically delete the question and image so you are ready for the next one
        clearInputs();

    } catch (error) {
        resultDiv.textContent = "Error: " + error.message;
        resultDiv.className = "";
    }
});