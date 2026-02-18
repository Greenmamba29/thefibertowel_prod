
import asyncio
import os
import base64
from dotenv import load_dotenv
from emergentintegrations.llm.chat import LlmChat, UserMessage

# Load environment variables
load_dotenv('/app/backend/.env')

# Get API Key
api_key = os.getenv("EMERGENT_LLM_KEY")
if not api_key:
    print("Error: EMERGENT_LLM_KEY not found in environment variables.")
    exit(1)

async def generate_image(prompt, filename):
    print(f"Generating {filename}...")
    chat = LlmChat(api_key=api_key, session_id="image-gen-session", system_message="You are a helpful AI assistant")
    chat.with_model("gemini", "gemini-3-pro-image-preview").with_params(modalities=["image", "text"])

    msg = UserMessage(text=prompt)
    try:
        text, images = await chat.send_message_multimodal_response(msg)
        
        if images:
            # Save the first image
            img_data = base64.b64decode(images[0]['data'])
            output_dir = "/app/frontend/public/assets/images"
            os.makedirs(output_dir, exist_ok=True)
            output_path = os.path.join(output_dir, filename)
            
            with open(output_path, "wb") as f:
                f.write(img_data)
            print(f"Saved {filename}")
        else:
            print(f"No image generated for {filename}")
    except Exception as e:
        print(f"Error generating {filename}: {e}")

async def main():
    tasks = [
        generate_image(
            "Cinematic close-up of a futuristic high-tech fiber towel frame with integrated digital display, dark moody lighting, elegant, photorealistic, 8k, ultra-detailed, luxury product photography style", 
            "hero_bg.png"
        ),
        generate_image(
            "Abstract visualization of a private in-lens digital display interface, glowing blue data on black background, minimal, futuristic UI, 8k", 
            "feature_display.png"
        ),
        generate_image(
            "Abstract visualization of AI voice assistant sound waves, glowing blue and silver, minimal, elegant, dark background, 8k", 
            "feature_voice.png"
        ),
        generate_image(
            "Abstract visualization of long-lasting battery power, glowing energy core, minimal, dark background, high tech, 8k", 
            "feature_battery.png"
        ),
        generate_image(
            "FiberTowel Horizon Black edition, sleek matte black texture, luxury product photography, dramatic lighting, folded elegantly, 8k", 
            "product_horizon_black.png"
        ),
        generate_image(
            "FiberTowel Titanium Silver edition, metallic silver finish, reflective, premium texture, luxury product photography, folded elegantly, 8k", 
            "product_titanium_silver.png"
        ),
        generate_image(
            "FiberTowel Carbon Edge edition, carbon fiber pattern, high-tech industrial design, luxury product photography, folded elegantly, 8k", 
            "product_carbon_edge.png"
        )
    ]
    await asyncio.gather(*tasks)

if __name__ == "__main__":
    asyncio.run(main())
