from fastapi import FastAPI, APIRouter, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional
import uuid
from datetime import datetime, timezone


ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")


# Define Bill Models
class Bill(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    bill_no: str
    customer_name: str
    mobile: str
    subtotal: float
    gst: float
    total: float
    date: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class BillCreate(BaseModel):
    customer_name: str
    mobile: str
    subtotal: float
    gst: float
    total: float

class BillUpdate(BaseModel):
    customer_name: Optional[str] = None
    mobile: Optional[str] = None
    subtotal: Optional[float] = None
    gst: Optional[float] = None
    total: Optional[float] = None


# Bill Routes
@api_router.post("/bills", response_model=Bill)
async def create_bill(bill_input: BillCreate):
    # Generate bill number
    last_bill = await db.bills.find_one(sort=[("bill_no", -1)], projection={"_id": 0, "bill_no": 1})
    if last_bill and last_bill.get("bill_no"):
        try:
            last_num = int(last_bill["bill_no"].replace("MH", ""))
            bill_no = f"MH{last_num + 1:04d}"
        except:
            bill_no = f"MH{1:04d}"
    else:
        bill_no = "MH0001"
    
    bill_dict = bill_input.model_dump()
    bill_obj = Bill(bill_no=bill_no, **bill_dict)
    
    # Convert to dict and serialize datetime
    doc = bill_obj.model_dump()
    doc['date'] = doc['date'].isoformat()
    
    await db.bills.insert_one(doc)
    return bill_obj

@api_router.get("/bills", response_model=List[Bill])
async def get_bills(search: Optional[str] = None):
    query = {}
    
    if search:
        query = {
            "$or": [
                {"bill_no": {"$regex": search, "$options": "i"}},
                {"customer_name": {"$regex": search, "$options": "i"}},
                {"mobile": {"$regex": search, "$options": "i"}}
            ]
        }
    
    bills = await db.bills.find(query, {"_id": 0}).sort("bill_no", -1).to_list(1000)
    
    # Convert ISO string timestamps back to datetime
    for bill in bills:
        if isinstance(bill['date'], str):
            bill['date'] = datetime.fromisoformat(bill['date'])
    
    return bills

@api_router.get("/bills/{bill_no}", response_model=Bill)
async def get_bill(bill_no: str):
    bill = await db.bills.find_one({"bill_no": bill_no}, {"_id": 0})
    if not bill:
        raise HTTPException(status_code=404, detail="Bill not found")
    
    if isinstance(bill['date'], str):
        bill['date'] = datetime.fromisoformat(bill['date'])
    
    return bill

@api_router.put("/bills/{bill_no}", response_model=Bill)
async def update_bill(bill_no: str, bill_update: BillUpdate):
    existing_bill = await db.bills.find_one({"bill_no": bill_no}, {"_id": 0})
    if not existing_bill:
        raise HTTPException(status_code=404, detail="Bill not found")
    
    update_data = bill_update.model_dump(exclude_unset=True)
    
    if update_data:
        await db.bills.update_one({"bill_no": bill_no}, {"$set": update_data})
    
    updated_bill = await db.bills.find_one({"bill_no": bill_no}, {"_id": 0})
    if isinstance(updated_bill['date'], str):
        updated_bill['date'] = datetime.fromisoformat(updated_bill['date'])
    
    return updated_bill

@api_router.delete("/bills/{bill_no}")
async def delete_bill(bill_no: str):
    result = await db.bills.delete_one({"bill_no": bill_no})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Bill not found")
    return {"message": "Bill deleted successfully"}


# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()