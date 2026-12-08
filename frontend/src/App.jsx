import { useCallback, useEffect, useState } from 'react'
import './App.css'
import Footer from './components/Footer.jsx'
import Header from './components/Header.jsx'
import About from './pages/About.jsx'
import Home from './pages/Home.jsx'
import Menu from './pages/Menu.jsx'
import { getCurrentCustomer, logoutCustomer } from './services/authApi.js'

// Use the URL hash (such as #/menu) to select a page without a routing library.
const PAGE_NAMES = ['home', 'menu', 'about']

function getPageFromHash() {
    const page = window.location.hash.replace(/^#\/?/, '').toLowerCase()
    return PAGE_NAMES.includes(page) ? page : 'home'
}

function App() {
    const [currentPage, setCurrentPage] = useState(getPageFromHash)
    const [isCartOpen, setIsCartOpen] = useState(false)

    // the cart lives here (not in Menu) so it stays filled when switching pages.
    // each entry looks like: { id, name, image, quantity }
    // it's plain React state, so refreshing the page empties it (that's fine for now)
    const [cartItems, setCartItems] = useState([])

    // total scoops across every flavor, e.g. 2 Vanilla + 1 Chocolate = 3
    const cartCount = cartItems.reduce((total, cartItem) => total + cartItem.quantity, 0)

    // `customer` is null when logged out, or holds customer details verified by FastAPI.
    // React must not treat locally saved data as proof that someone is logged in.
    const [customer, setCustomer] = useState(null)
    const [isCheckingSession, setIsCheckingSession] = useState(true)

    // Check for an existing login when the site opens or refreshes.
    // getCurrentCustomer() asks FastAPI and returns null if nobody is logged in.
    useEffect(() => {
        let ignore = false
        getCurrentCustomer()
            .then((verifiedCustomer) => {
                if (!ignore) setCustomer(verifiedCustomer)
            })
            .catch(() => {
                // If the backend cannot confirm a login, stay logged out.
                if (!ignore) setCustomer(null)
            })
            .finally(() => {
                if (!ignore) setIsCheckingSession(false)
            })
        return () => {
            ignore = true
        }
    }, [])

    // AuthUser.jsx calls this only after the backend confirms a successful login.
    // Saving the verified customer here lets the header and menu react to login.
    const handleLoginSuccess = useCallback((verifiedCustomer) => setCustomer(verifiedCustomer), [])

    // add scoops of a flavor; if it's already in the cart, just bump its quantity
    function addToCart(item, quantity) {
        // ignore anything that isn't a whole number of at least 1
        if (!Number.isInteger(quantity) || quantity < 1) return

        setCartItems((currentItems) => {
            const alreadyInCart = currentItems.some((cartItem) => cartItem.id === item.id)

            if (alreadyInCart) {
                // make a new array with the updated quantity (never change state directly)
                return currentItems.map((cartItem) =>
                    cartItem.id === item.id ? { ...cartItem, quantity: cartItem.quantity + quantity } : cartItem
                )
            }

            // new flavor: add it to the end of the cart
            return [...currentItems, { id: item.id, name: item.name, image: item.image, quantity }]
        })
    }

    // change a flavor's quantity by +1 or -1, but never go below 1 (use Remove for that)
    function changeCartQuantity(id, change) {
        setCartItems((currentItems) =>
            currentItems.map((cartItem) =>
                cartItem.id === id ? { ...cartItem, quantity: Math.max(1, cartItem.quantity + change) } : cartItem
            )
        )
    }

    // take a flavor out of the cart completely
    function removeFromCart(id) {
        setCartItems((currentItems) => currentItems.filter((cartItem) => cartItem.id !== id))
    }

    // Ask the backend to end the session before clearing the customer from React.
    // TODO (Harshini): If a future API request confirms that the login has expired
    // (such as a 401 response), help App.jsx clear `customer` to log the user out.
    const handleLogout = useCallback(async () => {
        try {
            await logoutCustomer()
            setCustomer(null)
            // the cart belongs to the logged-in customer, so empty and close it too
            setCartItems([])
            setIsCartOpen(false)
            // send them back to Home (our hashchange listener swaps the page)
            window.location.hash = '#/home'
        } catch (error) {
            // If FastAPI cannot confirm logout, don't pretend it succeeded.
            console.error('Logout failed:', error.message)
        }
    }, [])

    useEffect(() => {
        function handleHashChange() {
            setCurrentPage(getPageFromHash())
            window.scrollTo(0, 0)
        }
        window.addEventListener('hashchange', handleHashChange)
        return () => window.removeEventListener('hashchange', handleHashChange)
    }, [])

    return (
        <div className="app">
            <Header
                currentPage={currentPage}
                isCartOpen={isCartOpen}
                onCartToggle={() => setIsCartOpen((open) => !open)}
                onCartClose={() => setIsCartOpen(false)}
                cartItems={cartItems}
                cartCount={cartCount}
                onChangeCartQuantity={changeCartQuantity}
                onRemoveFromCart={removeFromCart}
                customer={isCheckingSession ? null : customer}
                onLogout={handleLogout}
            />
            <main className="page">
                {currentPage === 'home' && <Home />}
                {currentPage === 'menu' && (
                    <Menu customer={customer} onLoginSuccess={handleLoginSuccess} onAddToCart={addToCart} />
                )}
                {currentPage === 'about' && <About />}
            </main>
            <Footer />
        </div>
    )
}

export default App
