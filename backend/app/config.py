import os
from dotenv import load_dotenv

# Load env file if it exists
load_dotenv()

class Config:
    PROJECT_NAME = os.getenv("PROJECT_NAME", "Inventory & Order Management API")
    DATABASE_URL = os.getenv("DATABASE_URL", "postgresql://postgres:postgres@localhost:5432/inventory_db")
    
    # Allowed origins can be a comma-separated string or '*'
    # Fallback to standard react development ports
    ALLOWED_ORIGINS = os.getenv("ALLOWED_ORIGINS", "*")

settings = Config()
