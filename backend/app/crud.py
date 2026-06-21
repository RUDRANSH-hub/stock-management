from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError
from .exceptions import APIException
from . import models, schemas

# ----------------- PRODUCT CRUD -----------------
def get_product(db: Session, product_id: int):
    return db.query(models.Product).filter(models.Product.id == product_id).first()

def get_product_by_sku(db: Session, sku: str):
    return db.query(models.Product).filter(models.Product.sku == sku).first()

def get_products(db: Session, skip: int = 0, limit: int = 100):
    return db.query(models.Product).offset(skip).limit(limit).all()

def create_product(db: Session, product: schemas.ProductCreate):
    # Check unique SKU first
    db_product = get_product_by_sku(db, sku=product.sku)
    if db_product:
        raise APIException(
            status_code=400,
            message=f"Product with SKU '{product.sku}' already exists."
        )
    
    new_product = models.Product(
        sku=product.sku,
        name=product.name,
        price=product.price,
        quantity=product.quantity,
        description=product.description
    )
    db.add(new_product)
    try:
        db.commit()
        db.refresh(new_product)
        return new_product
    except IntegrityError:
        db.rollback()
        raise APIException(
            status_code=400,
            message="Database integrity error. SKU might already exist."
        )

def update_product(db: Session, product_id: int, product_update: schemas.ProductUpdate):
    db_product = get_product(db, product_id)
    if not db_product:
        raise APIException(
            status_code=404,
            message="Product not found"
        )
    
    # If SKU is updated, ensure uniqueness
    if product_update.sku is not None and product_update.sku != db_product.sku:
        existing = get_product_by_sku(db, sku=product_update.sku)
        if existing:
            raise APIException(
                status_code=400,
                message=f"Product with SKU '{product_update.sku}' already exists."
            )
            
    # Update fields
    update_data = product_update.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(db_product, key, value)
        
    try:
        db.commit()
        db.refresh(db_product)
        return db_product
    except IntegrityError:
        db.rollback()
        raise APIException(
            status_code=400,
            message="Database error. Check unique constraints."
        )

def delete_product(db: Session, product_id: int):
    db_product = get_product(db, product_id)
    if not db_product:
        raise APIException(
            status_code=404,
            message="Product not found"
        )
    
    try:
        db.delete(db_product)
        db.commit()
        return db_product
    except IntegrityError:
        db.rollback()
        raise APIException(
            status_code=400,
            message="Cannot delete product because it is referenced in one or more orders."
        )

# ----------------- CUSTOMER CRUD -----------------
def get_customer(db: Session, customer_id: int):
    return db.query(models.Customer).filter(models.Customer.id == customer_id).first()

def get_customer_by_email(db: Session, email: str):
    return db.query(models.Customer).filter(models.Customer.email == email.strip().lower()).first()

def get_customers(db: Session, skip: int = 0, limit: int = 100):
    return db.query(models.Customer).offset(skip).limit(limit).all()

def create_customer(db: Session, customer: schemas.CustomerCreate):
    # Check unique email
    email_clean = customer.email.strip().lower()
    db_customer = get_customer_by_email(db, email=email_clean)
    if db_customer:
        raise APIException(
            status_code=400,
            message=f"Customer with email '{customer.email}' already exists."
        )
    
    new_customer = models.Customer(
        name=customer.name,
        email=email_clean,
        phone=customer.phone
    )
    db.add(new_customer)
    try:
        db.commit()
        db.refresh(new_customer)
        return new_customer
    except IntegrityError:
        db.rollback()
        raise APIException(
            status_code=400,
            message="Database integrity error. Email might already exist."
        )

def delete_customer(db: Session, customer_id: int):
    db_customer = get_customer(db, customer_id)
    if not db_customer:
        raise APIException(
            status_code=404,
            message="Customer not found"
        )
    
    try:
        db.delete(db_customer)
        db.commit()
        return db_customer
    except IntegrityError:
        db.rollback()
        raise APIException(
            status_code=400,
            message="Cannot delete customer because they have order history."
        )

# ----------------- ORDER CRUD -----------------
def get_order(db: Session, order_id: int):
    return db.query(models.Order).filter(models.Order.id == order_id).first()

def get_orders(db: Session, skip: int = 0, limit: int = 100):
    return db.query(models.Order).order_by(models.Order.created_at.desc()).offset(skip).limit(limit).all()

def create_order(db: Session, order_create: schemas.OrderCreate):
    # 1. Validate customer exists
    customer = get_customer(db, order_create.customer_id)
    if not customer:
        raise APIException(
            status_code=404,
            message=f"Customer with ID {order_create.customer_id} not found."
        )
        
    total_amount = 0.0
    items_to_create = []
    
    # Process items and lock products to ensure accuracy
    for item in order_create.items:
        # with_for_update() locks the product row until the session commits or rolls back
        product = db.query(models.Product).with_for_update().filter(models.Product.id == item.product_id).first()
        
        if not product:
            raise APIException(
                status_code=404,
                message=f"Product with ID {item.product_id} not found."
            )
            
        # Inventory validation
        if product.quantity < item.quantity:
            raise APIException(
                status_code=400,
                message=f"Insufficient stock for product '{product.name}' (SKU: {product.sku}). Available: {product.quantity}, Requested: {item.quantity}."
            )
            
        # Deduct stock
        product.quantity -= item.quantity
        
        # Calculate total
        item_total = product.price * item.quantity
        total_amount += item_total
        
        # Keep track of the item to insert
        order_item = models.OrderItem(
            product_id=product.id,
            quantity=item.quantity,
            unit_price=product.price
        )
        items_to_create.append(order_item)
        
    # Create the order object
    new_order = models.Order(
        customer_id=order_create.customer_id,
        total_amount=total_amount,
        status="COMPLETED"
    )
    
    db.add(new_order)
    
    try:
        # Flush to get the order ID
        db.flush()
        
        # Link items to order and add them
        for item in items_to_create:
            item.order_id = new_order.id
            db.add(item)
            
        db.commit()
        db.refresh(new_order)
        return new_order
    except Exception as e:
        db.rollback()
        raise APIException(
            status_code=500,
            message=f"Failed to place order: {str(e)}"
        )

def delete_order(db: Session, order_id: int):
    # Lock order and products to restore inventory safely
    order = db.query(models.Order).filter(models.Order.id == order_id).first()
    if not order:
        raise APIException(
            status_code=404,
            message="Order not found"
        )
        
    try:
        # Restore stock for each item in the order if it was active
        if order.status != "CANCELLED":
            for item in order.items:
                product = db.query(models.Product).with_for_update().filter(models.Product.id == item.product_id).first()
                if product:
                    product.quantity += item.quantity
                    
        db.delete(order)
        db.commit()
        return order
    except Exception as e:
        db.rollback()
        raise APIException(
            status_code=500,
            message=f"Failed to cancel/delete order: {str(e)}"
        )
