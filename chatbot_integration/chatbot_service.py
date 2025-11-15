import os
from dotenv import load_dotenv
from huggingface_hub import InferenceClient


class ChatbotService:
    def __init__(self):
        load_dotenv()

        # 🔑 Meklē API atslēgu dažādos vides mainīgajos
        self.api_key = (
            os.getenv("HUGGINGFACE_API_KEY")
            or os.getenv("AI_API_KEY")
            or os.getenv("OPENAI_API_KEY")
        )

        if not self.api_key:
            print("[ChatbotService] API atslēga nav atrasta .env failā.")
            self.client = None
        else:
            # 🧠 Obligātais modelis no uzdevuma
            self.model = os.getenv("CHATBOT_MODEL", "katanemo/Arch-Router-1.5B")
            self.client = InferenceClient(model=self.model, token=self.api_key)

        # 💬 Sistēmas instrukcija latviski
        self.system_instruction = (
            "Tu esi noderīgs e-veikala asistents. "
            "Atbildi tikai uz jautājumiem par produktiem, piegādi un pasūtījumiem. "
            "Ja jautājums nav par e-veikalu, paskaidro, ka vari palīdzēt tikai ar veikala tēmām."
        )

    def get_chatbot_response(self, user_message, chat_history=None):
        """Izsauc MI modeli un iegūst atbildi."""
        if not self.client:
            return {"response": "AI čatbots nav konfigurēts. Pārbaudi API atslēgu .env failā."}

        if chat_history is None:
            chat_history = []

        # 🧾 Izveido pilnu promptu, kurā ir sistēmas instrukcija un lietotāja ziņa
        conversation = self.system_instruction + "\n\n"
        for msg in chat_history:
            role = msg.get("role", "user")
            content = msg.get("content", "")
            conversation += f"{role.capitalize()}: {content}\n"
        conversation += f"User: {user_message}\nAssistant:"

        try:
            # 🪄 Izmanto text_generation (jo Arch-Router neatbalsta chat_completion)
            completion = self.client.text_generation(
                prompt=conversation,
                max_new_tokens=256,
                temperature=0.5,
            )

            # 🔍 Notīra atbildi no liekiem simboliem
            response_text = completion.strip()
            return {"response": response_text}

        except Exception as e:
            err_text = str(e)
            if (
                "not supported" in err_text
                or "model_not_supported" in err_text
                or "Model is not supported" in err_text
            ):
                friendly = (
                    f"Kļūda: modelis '{self.model}' netiek atbalstīts ar pašreizējo API. "
                    "Pārbaudi, vai modelis eksistē un ir publiski pieejams Hugging Face vietnē: "
                    "https://huggingface.co/models"
                )
                return {"response": friendly}

            return {"response": f"Kļūda izsaucot MI modeli: {e}"} 
