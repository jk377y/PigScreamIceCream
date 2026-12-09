// Order API functions used by the shopping cart.
// Like authApi.js, requests use relative `/api/...` URLs (Vite proxies them to FastAPI locally).
// FastAPI figures out which customer is ordering from the login cookie, so we never send a customer ID.

/**
 * Send the customer's cart to FastAPI to place an order.
 *
 * @param {Array<Object>} cartItems - The cart entries from App.jsx: { id, name, image, quantity }.
 * @returns {Promise<number>} The new order's ID from FastAPI.
 * @throws {Error} With a friendly message if the order doesn't go through.
 *   A 401 (expired or missing login) also sets `error.status = 401` so App.jsx can log the customer out.
 */

// PLACE ORDER ENDPOINT
export async function placeOrder(cartItems) {
	// FastAPI only needs each flavor's ID and how many scoops (no names, images, or prices)
	const items = cartItems.map((cartItem) => ({
		flavor_id: cartItem.id,
		quantity: cartItem.quantity,
	}));

	let response;
	try {
		response = await fetch('/api/orders', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ items }),
			// sends the login cookie so FastAPI knows who is ordering
			credentials: 'include',
		});
	} catch {
		// fetch only fails like this when the server can't be reached at all
		throw new Error('Could not reach the server. Your cart is saved, so please try again in a moment.');
	}

	// 201 means the order was saved, so hand back its order number
	if (response.ok) {
		const data = await response.json();
		return data.order_id;
	}

	// 401 means the login is missing or expired
	if (response.status === 401) {
		const error = new Error('Your login session has expired. Please log in again, then place your order.');
		error.status = 401;
		throw error;
	}

	// 404 means one of the flavors in the cart isn't in the database anymore
	if (response.status === 404) {
		throw new Error('One of the flavors in your cart is no longer available. Please remove it and try again.');
	}

	// 409 means there isn't enough stock for one or more flavors
	if (response.status === 409) {
		throw new Error('One or more flavors don\'t have enough stock. Please adjust your cart and try again.');
	}

	// 422 means the cart info didn't pass FastAPI's checks
	if (response.status === 422) {
		throw new Error('Something in your cart doesn\'t look right. Please check your cart and try again.');
	}

	// anything else (like 503) is a problem on the server's side
	throw new Error('We couldn\'t place your order right now. Your cart is saved, so please try again in a moment.');
}
