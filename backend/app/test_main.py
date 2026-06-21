import os
# Configure the test database environment before importing the application
os.environ["DATABASE_URL"] = "sqlite:///./test_db.db"

import pytest
from server import app
from app.database import Base, engine

@pytest.fixture
def client():
    # Setup test configuration
    app.config["TESTING"] = True
    
    # Create tables in the SQLite test database
    Base.metadata.create_all(bind=engine)
    
    with app.test_client() as test_client:
        yield test_client
        
    # Tear down database tables after the test runs
    Base.metadata.drop_all(bind=engine)

# ----------------- PRODUCT TESTS -----------------
def test_create_and_get_product(client):
    payload = {
        "name": "Bluetooth Speaker",
        "sku": "SPK-BT-100",
        "price": 49.99,
        "quantity": 10,
        "description": "Portable audio"
    }
    response = client.post("/products", json=payload)
    assert response.status_code == 201
    data = response.get_json()
    assert data["sku"] == "SPK-BT-100"
    assert data["id"] is not None

    # Get product
    prod_id = data["id"]
    response = client.get(f"/products/{prod_id}")
    assert response.status_code == 200
    assert response.get_json()["name"] == "Bluetooth Speaker"

def test_duplicate_sku_fails(client):
    payload = {
        "name": "Keyboard",
        "sku": "KEY-USB-01",
        "price": 19.99,
        "quantity": 50
    }
    # First creation
    response = client.post("/products", json=payload)
    assert response.status_code == 201

    # Second creation (same SKU)
    response = client.post("/products", json=payload)
    assert response.status_code == 400
    assert "already exists" in response.get_json()["detail"]

# ----------------- CUSTOMER TESTS -----------------
def test_create_and_delete_customer(client):
    payload = {
        "name": "Alice Smith",
        "email": "alice@example.com",
        "phone": "555-1234"
    }
    response = client.post("/customers", json=payload)
    assert response.status_code == 201
    cust_id = response.get_json()["id"]

    # Duplicate email fails
    response = client.post("/customers", json=payload)
    assert response.status_code == 400

    # Delete customer
    response = client.delete(f"/customers/{cust_id}")
    assert response.status_code == 200

# ----------------- ORDER TESTS (BUSINESS LOGIC) -----------------
def test_order_creation_success_reduces_stock(client):
    # 1. Create product (Stock = 10)
    prod_res = client.post("/products", json={
        "name": "Widget",
        "sku": "WDG-01",
        "price": 10.0,
        "quantity": 10
    })
    product_id = prod_res.get_json()["id"]

    # 2. Create customer
    cust_res = client.post("/customers", json={
        "name": "Bob",
        "email": "bob@example.com"
    })
    customer_id = cust_res.get_json()["id"]

    # 3. Create order for 3 Widgets
    order_payload = {
        "customer_id": customer_id,
        "items": [
            {"product_id": product_id, "quantity": 3}
        ]
    }
    order_res = client.post("/orders", json=order_payload)
    assert order_res.status_code == 201
    order_data = order_res.get_json()
    assert order_data["total_amount"] == 30.0  # 10.0 * 3
    assert order_data["status"] == "COMPLETED"

    # 4. Check product stock (should be 7)
    prod_check = client.get(f"/products/{product_id}")
    assert prod_check.get_json()["quantity"] == 7

def test_order_insufficient_stock_fails_rollback(client):
    # 1. Create product (Stock = 5)
    prod_res = client.post("/products", json={
        "name": "Gadget",
        "sku": "GDG-01",
        "price": 20.0,
        "quantity": 5
    })
    product_id = prod_res.get_json()["id"]

    # 2. Create customer
    cust_res = client.post("/customers", json={
        "name": "Bob",
        "email": "bob@example.com"
    })
    customer_id = cust_res.get_json()["id"]

    # 3. Try to order 6 Gadgets (insufficient stock)
    order_payload = {
        "customer_id": customer_id,
        "items": [
            {"product_id": product_id, "quantity": 6}
        ]
    }
    order_res = client.post("/orders", json=order_payload)
    assert order_res.status_code == 400
    assert "Insufficient stock" in order_res.get_json()["detail"]

    # 4. Check product stock (must remain 5 - transaction rolled back)
    prod_check = client.get(f"/products/{product_id}")
    assert prod_check.get_json()["quantity"] == 5

def test_cancel_order_restores_stock(client):
    # 1. Create product (Stock = 8)
    prod_res = client.post("/products", json={
        "name": "Thing",
        "sku": "THG-01",
        "price": 5.0,
        "quantity": 8
    })
    product_id = prod_res.get_json()["id"]

    # 2. Create customer
    cust_res = client.post("/customers", json={
        "name": "Bob",
        "email": "bob@example.com"
    })
    customer_id = cust_res.get_json()["id"]

    # 3. Create order for 4 items (Stock becomes 4)
    order_res = client.post("/orders", json={
        "customer_id": customer_id,
        "items": [{"product_id": product_id, "quantity": 4}]
    })
    order_id = order_res.get_json()["id"]

    # Verify stock deducted
    prod_check_1 = client.get(f"/products/{product_id}")
    assert prod_check_1.get_json()["quantity"] == 4

    # 4. Cancel/Delete order
    del_res = client.delete(f"/orders/{order_id}")
    assert del_res.status_code == 200

    # 5. Check stock restored (should be 8 again)
    prod_check_2 = client.get(f"/products/{product_id}")
    assert prod_check_2.get_json()["quantity"] == 8
