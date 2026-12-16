from fastapi import FastAPI,HTTPException,Response, Cookie
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, EmailStr, Field, field_validator
from sqlalchemy.exc import SQLAlchemyError

from database import test_db_connection, engine, text

from auth import (
    register_customer,
    authenticate_customer,
    create_access_token,
    verify_access_token,
    get_customer_by_id
)    


# ==========================================
# Customer Registration Request
# ==========================================

class CustomerRegistration(BaseModel):
    """
    Defines the information React must send when a customer signs up.
    FastAPI automatically validates these fields before registration.
    """
    

    customer_name: str = Field(min_length=1, max_length=50)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)



# ==========================================
# Customer Order Request Models
# ==========================================

class OrderItemRequest(BaseModel):
    """
    Defines one flavor and its quantity in the customer's cart.
    FastAPI validates these values before processing the order.
    """

    flavor_id: str = Field(min_length=1, max_length=10)

    # Quantity must be a positive whole number.
    # strict=True prevents values such as 2.5 or True.
    quantity: int = Field(gt=0, strict=True)


class OrderRequest(BaseModel):
    """
    Defines the complete shopping cart sent by the frontend.
    """

    # A customer must order at least one item.
    items: list[OrderItemRequest] = Field(min_length=1)

    # Prevent the same flavor from appearing more than once.
    @field_validator("items")
    @classmethod
    def validate_unique_flavors(cls, items):
        flavor_ids = [item.flavor_id for item in items]

        if len(flavor_ids) != len(set(flavor_ids)):
            raise ValueError("The same flavor cannot appear more than once.")

        return items


app = FastAPI(
    title="PigScream Ice Cream API"
)



# ==========================================
# Customer Login Request
# ==========================================

class CustomerLogin(BaseModel):
    """
    Defines the information React must send when a customer logs in.
    FastAPI automatically validates the email and password fields.
    """

    email: EmailStr
    password: str = Field(min_length=1, max_length=128)




# ==========================================
# Customer Registration Endpoint
# ==========================================

@app.post("/api/auth/register", status_code=201)
def register_new_customer(customer: CustomerRegistration):
    """
    Receive signup information from React and create a customer account.
    """

    try:
        # Pass the validated signup information to auth.py.
        new_customer = register_customer(
            customer_name=customer.customer_name,
            email=str(customer.email),
            password=customer.password
        )

        # A None result means the email is already registered.
        if new_customer is None:
            raise HTTPException(
                status_code=409,
                detail="This email is already registered."
            )

        # Return safe customer information, never the password or its hash.
        return {
            "message": "Account created successfully!",
            "customer": new_customer
        }

    except HTTPException:
        # Preserve intentional HTTP errors, such as duplicate email.
        raise

    except SQLAlchemyError:
        # Do not expose database details to the customer.
        raise HTTPException(
            status_code=503,
            detail="Registration is temporarily unavailable. Please try again."
        )

    


# ==========================================
# Customer Login Endpoint
# ==========================================

@app.post("/api/auth/login")
def login_customer(customer: CustomerLogin, response: Response):
    """
    Authenticate a customer and create a login session.

    If credentials are correct, FastAPI creates a JWT
    and stores it in an HttpOnly browser cookie.
    """

    try:
        # Verify the customer's email and password against PostgreSQL.
        authenticated_customer = authenticate_customer(
            email=str(customer.email),
            password=customer.password
        )

        # Use the same error message for an incorrect email or password.
        if authenticated_customer is None:
            raise HTTPException(
                status_code=401,
                detail="Invalid email or password."
            )

        # Create a signed JWT containing the customer's ID.
        access_token = create_access_token(
            authenticated_customer["customer_id"]
        )

        # Store the JWT in an HttpOnly cookie.
        # JavaScript running in the browser cannot read this cookie.
        response.set_cookie(
            key="access_token",
            value=access_token,
            httponly=True,
            secure=False,  # Local development only; use True in production HTTPS.
            samesite="lax",
            max_age=60 * 60,
            path="/"
        )

        # Return safe customer information to React.
        return {
            "message": "Login successful!",
            "customer": authenticated_customer
        }

    except HTTPException:
        # Preserve the intentional 401 login error.
        raise

    except SQLAlchemyError:
        # Do not expose internal database details to the customer.
        raise HTTPException(
            status_code=503,
            detail="Login is temporarily unavailable. Please try again."
        )



# ==========================================
# Customer Logout Endpoint
# ==========================================

@app.post("/api/auth/logout")
def logout_customer(response: Response):
    """
    Log out the customer by clearing the authentication cookie.

    This removes the JWT cookie from the customer's browser.
    The customer account remains stored in PostgreSQL.
    """

    response.delete_cookie(
        key="access_token",
        httponly=True,
        secure=False,  # Local development only; use True in production HTTPS.
        samesite="lax",
        path="/"
    )

    #print("Logout response headers:", response.headers)

    return {
        "message": "Logout successful!"
    }

# ==========================================
# Get Current Logged-In Customer Endpoint
# ==========================================

@app.get("/api/auth/me")
def get_current_customer(
    access_token: str | None = Cookie(default=None)
):
    """
    Check whether a customer is logged in.

    Reads the JWT from the browser's access_token cookie,
    verifies it, and returns the customer's safe account information.
    """

    # Check whether the browser sent an authentication cookie.
    if not access_token:
        raise HTTPException(
            status_code=401,
            detail="You are not logged in. Please log in."
        )

    # Verify the JWT and retrieve the customer ID.
    customer_id = verify_access_token(access_token)

    # Reject missing, invalid, or expired authentication tokens.
    if customer_id is None:
        raise HTTPException(
            status_code=401,
            detail="Your session is invalid or expired. Please log in again."
        )

    # Retrieve the customer's information from PostgreSQL.
    customer = get_customer_by_id(customer_id)

    # Check whether the customer account still exists.
    if customer is None:
        raise HTTPException(
            status_code=401,
            detail="Customer account could not be found. Please log in again."
        )

    # Return safe customer information to the frontend.
    return {
        "message": "Customer is logged in.",
        "customer": customer
    }


@app.get("/health")
def health_check():
    return {"status": "ok"}


#database connection
@app.get("/db-health")
def database_health_check():
    is_connected = test_db_connection()

    if is_connected:
        return {
            "status": "connected",
            "database": "PostgreSQL",
            "message": "Database connection successful!"
        }

    raise HTTPException(
        status_code=503,
        detail="Database connection failed"
    )


# Allow the React frontend to communicate with FastAPI
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Temporary endpoint to test React-to-FastAPI communication
@app.get("/api/message")
def get_api_message():
    return {
        "message": "Hello from PigScream FastAPI backend!"
    }


# ==========================================
# Get All Ice Cream Flavors Endpoint
# ==========================================

@app.get("/api/flavors")
def get_all_flavors():
    """
    Retrieve all ice cream flavors and their category names
    from PostgreSQL and return them as a JSON array.
    """

    # SQL query: Join flavors with categories so the frontend
    # receives the category name instead of only the category ID.
    query = text("""
        SELECT
            f.flavor_id,
            f.flavor_name,
            c.category_name,
            f.description,
            f.serving_size_grams,
            f.calories,
            f.fat_grams,
            f.sugar_grams,
            f.ingredients,
            f.allergens,
            f.image_filename,
            f.price,
            f.availability_status,
            f.stock_quantity
        FROM public.flavors AS f
        JOIN public.categories AS c
            ON f.category_id = c.category_id
        ORDER BY f.flavor_name;
    """)

    try:
        # Open a connection using the existing database engine.
        with engine.connect() as connection:
            result = connection.execute(query)

            # Convert database rows into dictionaries.
            flavors = [
                dict(row._mapping)
                for row in result
            ]

            # Return all flavors as a JSON array.
            return flavors

    except SQLAlchemyError:
        # Do not expose internal database details to the frontend.
        raise HTTPException(
            status_code=503,
            detail="Unable to retrieve flavors at this time. Please try again."
        )



# ==========================================
# Place Customer Order Endpoint
# ==========================================

@app.post("/api/orders", status_code=201)
def place_order(
    order: OrderRequest,
    access_token: str | None = Cookie(default=None)
):
    """
    Create a customer order and save all its flavor items.

    The customer ID comes from the verified JWT cookie.
    The frontend does not provide the customer ID.
    """

    # ------------------------------------------
    # 1. Verify the customer's login session
    # ------------------------------------------

    if not access_token:
        raise HTTPException(
            status_code=401,
            detail="You are not logged in. Please log in."
        )

    # Verify the JWT and retrieve the authenticated customer ID.
    customer_id = verify_access_token(access_token)

    if customer_id is None:
        raise HTTPException(
            status_code=401,
            detail="Your session is invalid or expired. Please log in again."
        )

    try:
        # Confirm that the customer account still exists.
        customer = get_customer_by_id(customer_id)

        if customer is None:
            raise HTTPException(
                status_code=401,
                detail="Customer account could not be found. Please log in again."
            )

        # ------------------------------------------
        # 2. Start one database transaction
        # ------------------------------------------

        # All database changes inside this block are committed
        # together if successful, or rolled back if an error occurs.
        with engine.begin() as connection:

            # ------------------------------------------
            # 3. Validate flavors and retrieve prices
            # ------------------------------------------

            flavor_prices = {}

            for item in order.items:

                flavor = connection.execute(
                    text("""
                        SELECT flavor_id, price
                        FROM public.flavors
                        WHERE flavor_id = :flavor_id
                    """),
                    {"flavor_id": item.flavor_id}
                ).mappings().first()

                # Reject the request if a flavor does not exist.
                if flavor is None:
                    raise HTTPException(
                        status_code=404,
                        detail=f"Flavor '{item.flavor_id}' was not found."
                    )

                # Keep the price retrieved from PostgreSQL.
                flavor_prices[item.flavor_id] = flavor["price"]

            # ------------------------------------------
            # 4. Subtract inventory for each flavor
            # ------------------------------------------

            # Update flavors in the same (sorted) order every time.
            # This lowers the chance of two orders blocking each other (deadlock).
            for item in sorted(order.items, key=lambda item: item.flavor_id):

                # PostgreSQL only subtracts if enough stock is available.
                # Doing the math in the database keeps simultaneous orders safe.
                updated_stock = connection.execute(
                    text("""
                        UPDATE public.flavors
                        SET stock_quantity = stock_quantity - :quantity
                        WHERE flavor_id = :flavor_id
                          AND stock_quantity >= :quantity
                        RETURNING stock_quantity
                    """),
                    {"flavor_id": item.flavor_id, "quantity": item.quantity}
                ).first()

                # No row returned means there was not enough stock.
                # Raising here rolls back the whole transaction,
                # including any inventory already subtracted above.
                if updated_stock is None:
                    raise HTTPException(
                        status_code=409,
                        detail=f"Not enough stock for flavor '{item.flavor_id}'. Please lower the quantity and try again."
                    )

            # ------------------------------------------
            # 5. Create the order
            # ------------------------------------------

            order_result = connection.execute(
                text("""
                    INSERT INTO public.orders (customer_id)
                    VALUES (:customer_id)
                    RETURNING order_id
                """),
                {"customer_id": customer_id}
            )

            # Save the newly generated order ID.
            order_id = order_result.scalar_one()

            # ------------------------------------------
            # 6. Save each flavor in the order
            # ------------------------------------------

            for item in order.items:

                connection.execute(
                    text("""
                        INSERT INTO public.order_items
                            (order_id, flavor_id, quantity, unit_price)
                        VALUES
                            (:order_id, :flavor_id, :quantity, :unit_price)
                    """),
                    {
                        "order_id": order_id,
                        "flavor_id": item.flavor_id,
                        "quantity": item.quantity,
                        "unit_price": flavor_prices[item.flavor_id]
                    }
                )

        # The transaction has committed successfully.
        return {
            "message": "Order placed successfully!",
            "order_id": order_id
        }

    except SQLAlchemyError:
        # If a database operation fails, engine.begin()
        # automatically rolls back the entire transaction.
        raise HTTPException(
            status_code=503,
            detail="Unable to place your order at this time. Please try again."
        )

# Test endpoint to verify automated backend deployments
@app.get("/api/deployment-test")
def deployment_test():
    return {
        "status": "success",
        "message": "Hello from Cloud9! Automated backend deployment is working."
    }
