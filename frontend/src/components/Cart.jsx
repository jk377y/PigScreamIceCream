import placeholderImage from '../assets/placeholder-image.jpg'

// if a flavor image fails to load, swap in the placeholder
// (the check stops an endless loop if the placeholder itself fails)
function handleImageError(event) {
    if (event.currentTarget.getAttribute('src') === placeholderImage) return
    event.currentTarget.src = placeholderImage
}

// floating cart panel; the cart itself is stored in App.jsx
const Cart = ({
    cartItems,
    cartCount,
    onChangeQuantity,
    onRemove,
    onPlaceOrder,
    isPlacingOrder,
    orderMessage,
    isLoggedIn,
    onClose,
}) => {
    return (
        <aside id="cart-panel" className="cart-panel" aria-label="Shopping cart">
            <div className="cart-header">
                <h2 className="cart-title">Your Cart</h2>
                <button type="button" className="close-btn" onClick={onClose} aria-label="Close cart">
                    ✕
                </button>
            </div>

            {cartItems.length === 0 ? (
                <div className="cart-empty">
                    <span className="cart-empty-icon" aria-hidden="true">🍨</span>
                    <p>Your cart is empty.</p>
                    <p className="cart-empty-hint">Pick out some flavors from our menu!</p>
                </div>
            ) : (
                <>
                    {/* one row per flavor in the cart */}
                    <ul className="cart-list">
                        {cartItems.map((cartItem) => (
                            <li key={cartItem.id} className="cart-item">
                                <img
                                    className="cart-item-image"
                                    src={cartItem.image || placeholderImage}
                                    alt=""
                                    onError={handleImageError}
                                />
                                <div className="cart-item-info">
                                    <span className="cart-item-name">{cartItem.name}</span>
                                    <div className="cart-item-controls">
                                        <div className="quantity-selector">
                                            <button
                                                type="button"
                                                className="quantity-btn"
                                                onClick={() => onChangeQuantity(cartItem.id, -1)}
                                                disabled={cartItem.quantity <= 1 || isPlacingOrder}
                                                aria-label={`Decrease ${cartItem.name} quantity`}
                                            >
                                                −
                                            </button>
                                            <span className="quantity-value" aria-live="polite">{cartItem.quantity}</span>
                                            <button
                                                type="button"
                                                className="quantity-btn"
                                                onClick={() => onChangeQuantity(cartItem.id, 1)}
                                                disabled={isPlacingOrder}
                                                aria-label={`Increase ${cartItem.name} quantity`}
                                            >
                                                +
                                            </button>
                                        </div>
                                        <button
                                            type="button"
                                            className="cart-remove-btn"
                                            onClick={() => onRemove(cartItem.id)}
                                            disabled={isPlacingOrder}
                                            aria-label={`Remove ${cartItem.name} from cart`}
                                        >
                                            Remove
                                        </button>
                                    </div>
                                </div>
                            </li>
                        ))}
                    </ul>

                    <p className="cart-total">
                        Total: {cartCount} {cartCount === 1 ? 'scoop' : 'scoops'}
                    </p>

                    {/* only usable when logged in, and locked while the order is being sent */}
                    <button
                        type="button"
                        className="place-order-btn"
                        onClick={onPlaceOrder}
                        disabled={!isLoggedIn || isPlacingOrder}
                    >
                        {isPlacingOrder ? 'Placing Order...' : 'Place Order'}
                    </button>
                    {!isLoggedIn && <p className="cart-login-hint">Please log in to place your order.</p>}
                </>
            )}

            {/* success or error from the last order attempt (shown even after the cart empties) */}
            {orderMessage && (
                <p className={`cart-message cart-message-${orderMessage.type}`} role="status">
                    {orderMessage.text}
                </p>
            )}
        </aside>
    )
}

export default Cart
