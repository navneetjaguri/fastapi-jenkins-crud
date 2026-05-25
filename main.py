# pyrefly: ignore [missing-import]
from fastapi import FastAPI, HTTPException ,Request
# pyrefly: ignore [missing-import]
from pydantic import BaseModel
from typing import List, Optional
# pyrefly: ignore [missing-import]
from fastapi.responses import FileResponse
# pyrefly: ignore [missing-import]
from fastapi.staticfiles import StaticFiles
# pyrefly: ignore [missing-import]
from fastapi.middleware.cors import CORSMiddleware
import datetime

app = FastAPI(title="CRUD Testing API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],

)

class ItemBase(BaseModel):
    name: str
    description: Optional[str] = None
    completed: bool = False

class ItemCreate(ItemBase):
    pass

class ItemUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    completed: Optional[bool] = None

class Item(ItemBase):
    id: int

items_db = [
    {"id": 1, "name": "Launch TaskSphere Dashboard", "description": "Deploy the premium Vanilla HTML/CSS/JS frontend interface", "completed": True},
    {"id": 2, "name": "Review REST API Handlers", "description": "Verify that FastAPI validation routes and middleware run successfully", "completed": False},
    {"id": 3, "name": "Configure Database Integration", "description": "Connect a PostgreSQL or SQLite database for persistent storage", "completed": False}
]

app.mount("/static", StaticFiles(directory="static"), name="static")

@app.get("/", summary="Root Endpoint")
def read_root():
    return FileResponse("static/index.html")

@app.post("/api/items", response_model=Item, status_code=201, summary="Create an item")
def create_item(item: ItemCreate):
    new_id = max((i["id"] for i in items_db), default=0) + 1
    new_item = {"id": new_id, **item.model_dump()}
    items_db.append(new_item)
    return new_item

@app.get("/api/items", response_model=List[Item], summary="Get all items")
def get_items():
    return items_db

@app.get("/api/items/{item_id}", response_model=Item, summary="Get an item by ID")
def get_item(item_id: int):
    item = next((i for i in items_db if i["id"] == item_id), None)
    if item is None:
        raise HTTPException(status_code=404, detail="Item not found")
    return item

@app.put("/api/items/{item_id}", response_model=Item, summary="Update an item")
def update_item(item_id: int, item_update: ItemUpdate):
    index = next((index for (index, d) in enumerate(items_db) if d["id"] == item_id), None)
    if index is None:
        raise HTTPException(status_code=404, detail="Item not found")
    
    update_data = item_update.model_dump(exclude_unset=True)
    items_db[index].update(update_data)
    return items_db[index]

@app.patch("/api/items/{item_id}", response_model=Item, summary="Partially update an item")
def patch_item(item_id: int, item_update: ItemUpdate):
    index = next((index for (index, d) in enumerate(items_db) if d["id"] == item_id), None)
    if index is None:
        raise HTTPException(status_code=404, detail="Item not found")

    update_data = item_update.model_dump(exclude_unset=True)
    items_db[index].update(update_data)
    return items_db[index]

@app.delete("/api/items/{item_id}", summary="Delete an item")
def delete_item(item_id: int):
    index = next((index for (index, d) in enumerate(items_db) if d["id"] == item_id), None)
    if index is None:
        raise HTTPException(status_code=404, detail="Item not found")
    
    deleted_item = items_db.pop(index)
    return {"message": "Item deleted successfully", "deleted_item": deleted_item}