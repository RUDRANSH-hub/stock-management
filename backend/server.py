import os
import sys
# Add the script's directory to the python search path to resolve local imports (needed for portable python)
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from flask import Flask, request, jsonify, g
from flask_cors import CORS
from pydantic import ValidationError

from app.database import engine, Base, SessionLocal
from app.exceptions import APIException
from app import crud, schemas, models
from app.config import settings

# Create database tables (if they don't already exist)
Base.metadata.create_all(bind=engine)

app = Flask(__name__)

# Enable CORS using settings
CORS(app, resources={r"/*": {"origins": settings.ALLOWED_ORIGINS}})

# Helper to retrieve DB session from Flask 'g' context
def get_db():
    if 'db' not in g:
        g.db = SessionLocal()
    return g.db

@app.teardown_appcontext
def close_db(exception=None):
    db = g.pop('db', None)
    if db is not None:
        db.close()

# ----------------- GLOBAL ERROR HANDLERS -----------------
@app.errorhandler(APIException)
def handle_api_exception(error):
    return jsonify({"detail": error.message}), error.status_code

@app.errorhandler(ValidationError)
def handle_validation_error(error):
    # Formats pydantic list of validation errors into a single string for frontend toast alerts
    error_msgs = []
    for err in error.errors():
        loc = " -> ".join(str(l) for l in err.get("loc", []))
        msg = err.get("msg", "Validation error")
        error_msgs.append(f"[{loc}] {msg}")
    return jsonify({"detail": "; ".join(error_msgs)}), 400

@app.errorhandler(404)
def resource_not_found(error):
    return jsonify({"detail": "Requested resource not found"}), 404

@app.errorhandler(500)
def server_error(error):
    return jsonify({"detail": f"Internal Server Error: {str(error)}"}), 500

# ----------------- ROOT ENDPOINT -----------------
@app.route("/", methods=["GET"])
def read_root():
    return jsonify({"message": "Welcome to the StockSync Flask API. Visit /docs or read README.md for endpoint lists."})

# ----------------- PRODUCT ENDPOINTS -----------------
@app.route("/products", methods=["POST"])
def create_product():
    data = request.get_json() or {}
    product_in = schemas.ProductCreate(**data)
    db = get_db()
    product = crud.create_product(db=db, product=product_in)
    
    response_data = schemas.ProductResponse.model_validate(product).model_dump()
    return jsonify(response_data), 201

@app.route("/products", methods=["GET"])
def read_products():
    skip = request.args.get("skip", default=0, type=int)
    limit = request.args.get("limit", default=100, type=int)
    db = get_db()
    products = crud.get_products(db=db, skip=skip, limit=limit)
    
    response_data = [schemas.ProductResponse.model_validate(p).model_dump() for p in products]
    return jsonify(response_data), 200

@app.route("/products/<int:id>", methods=["GET"])
def read_product(id):
    db = get_db()
    product = crud.get_product(db=db, product_id=id)
    if not product:
        return jsonify({"detail": "Product not found"}), 404
        
    response_data = schemas.ProductResponse.model_validate(product).model_dump()
    return jsonify(response_data), 200

@app.route("/products/<int:id>", methods=["PUT"])
def update_product(id):
    data = request.get_json() or {}
    product_update = schemas.ProductUpdate(**data)
    db = get_db()
    product = crud.update_product(db=db, product_id=id, product_update=product_update)
    
    response_data = schemas.ProductResponse.model_validate(product).model_dump()
    return jsonify(response_data), 200

@app.route("/products/<int:id>", methods=["DELETE"])
def delete_product(id):
    db = get_db()
    # 1. Fetch details first
    product = crud.get_product(db=db, product_id=id)
    if not product:
        return jsonify({"detail": "Product not found"}), 404
    # 2. Serialize details before deletion
    response_data = schemas.ProductResponse.model_validate(product).model_dump()
    # 3. Perform deletion
    crud.delete_product(db=db, product_id=id)
    return jsonify(response_data), 200

# ----------------- CUSTOMER ENDPOINTS -----------------
@app.route("/customers", methods=["POST"])
def create_customer():
    data = request.get_json() or {}
    customer_in = schemas.CustomerCreate(**data)
    db = get_db()
    customer = crud.create_customer(db=db, customer=customer_in)
    
    response_data = schemas.CustomerResponse.model_validate(customer).model_dump()
    return jsonify(response_data), 201

@app.route("/customers", methods=["GET"])
def read_customers():
    skip = request.args.get("skip", default=0, type=int)
    limit = request.args.get("limit", default=100, type=int)
    db = get_db()
    customers = crud.get_customers(db=db, skip=skip, limit=limit)
    
    response_data = [schemas.CustomerResponse.model_validate(c).model_dump() for c in customers]
    return jsonify(response_data), 200

@app.route("/customers/<int:id>", methods=["GET"])
def read_customer(id):
    db = get_db()
    customer = crud.get_customer(db=db, customer_id=id)
    if not customer:
        return jsonify({"detail": "Customer not found"}), 404
        
    response_data = schemas.CustomerResponse.model_validate(customer).model_dump()
    return jsonify(response_data), 200

@app.route("/customers/<int:id>", methods=["DELETE"])
def delete_customer(id):
    db = get_db()
    # 1. Fetch details first
    customer = crud.get_customer(db=db, customer_id=id)
    if not customer:
        return jsonify({"detail": "Customer not found"}), 404
    # 2. Serialize details before deletion
    response_data = schemas.CustomerResponse.model_validate(customer).model_dump()
    # 3. Perform deletion
    crud.delete_customer(db=db, customer_id=id)
    return jsonify(response_data), 200

# ----------------- ORDER ENDPOINTS -----------------
@app.route("/orders", methods=["POST"])
def create_order():
    data = request.get_json() or {}
    order_in = schemas.OrderCreate(**data)
    db = get_db()
    order = crud.create_order(db=db, order_create=order_in)
    
    response_data = schemas.OrderResponse.model_validate(order).model_dump()
    return jsonify(response_data), 201

@app.route("/orders", methods=["GET"])
def read_orders():
    skip = request.args.get("skip", default=0, type=int)
    limit = request.args.get("limit", default=100, type=int)
    db = get_db()
    orders = crud.get_orders(db=db, skip=skip, limit=limit)
    
    response_data = [schemas.OrderResponse.model_validate(o).model_dump() for o in orders]
    return jsonify(response_data), 200

@app.route("/orders/<int:id>", methods=["GET"])
def read_order(id):
    db = get_db()
    order = crud.get_order(db=db, order_id=id)
    if not order:
        return jsonify({"detail": "Order not found"}), 404
        
    response_data = schemas.OrderResponse.model_validate(order).model_dump()
    return jsonify(response_data), 200

@app.route("/orders/<int:id>", methods=["DELETE"])
def delete_order(id):
    db = get_db()
    # 1. Fetch details first
    order = crud.get_order(db=db, order_id=id)
    if not order:
        return jsonify({"detail": "Order not found"}), 404
    # 2. Serialize details (loads lazy relations Customer and items in memory)
    response_data = schemas.OrderResponse.model_validate(order).model_dump()
    # 3. Perform deletion
    crud.delete_order(db=db, order_id=id)
    return jsonify(response_data), 200

# ----------------- DASHBOARD STATS ENDPOINT -----------------
@app.route("/dashboard/stats", methods=["GET"])
def get_dashboard_stats():
    db = get_db()
    total_products = db.query(models.Product).count()
    total_customers = db.query(models.Customer).count()
    total_orders = db.query(models.Order).count()
    
    # Products with stock quantity <= 5 are considered low stock
    low_stock = db.query(models.Product).filter(models.Product.quantity <= 5).all()
    
    low_stock_serialized = [
        {
            "id": p.id,
            "sku": p.sku,
            "name": p.name,
            "price": p.price,
            "quantity": p.quantity,
            "description": p.description
        } for p in low_stock
    ]
    
    return jsonify({
        "total_products": total_products,
        "total_customers": total_customers,
        "total_orders": total_orders,
        "low_stock_products": low_stock_serialized
    }), 200

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=8000, debug=True)
