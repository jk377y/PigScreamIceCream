import { useCallback, useEffect, useState } from 'react'
import AuthUser from '../components/AuthUser.jsx'
import CategoryNav from '../components/CategoryNav.jsx'
import ItemCard from '../components/ItemCard.jsx'
import ItemDetails from '../components/ItemDetails.jsx'
import { getFlavorImageUrl } from '../utils/flavorImage.js'

// the "show everything" option at the start of the category bar
const ALL_CATEGORIES = 'All Flavors'

// show a number of grams like "75 g", or "Not listed" if the database has no value
function formatGrams(value) {
    return value == null ? 'Not listed' : `${Number(value)} g`
}

// convert one flavor from the API (database column names) into the
// property names our ItemCard and ItemDetails components expect
function toMenuItem(flavor) {
    return {
        id: flavor.flavor_id,
        name: flavor.flavor_name,
        category: flavor.category_name,
        image: getFlavorImageUrl(flavor.image_filename),
        description: flavor.description,
        servingSize: formatGrams(flavor.serving_size_grams),
        calories: flavor.calories == null ? 'Not listed' : Number(flavor.calories),
        fat: formatGrams(flavor.fat_grams),
        sugar: formatGrams(flavor.sugar_grams),
        ingredients: flavor.ingredients,
        allergens: flavor.allergens, // kept exactly as written in the database
        price: flavor.price,
        availability: flavor.availability_status,
        stockQuantity: flavor.stock_quantity,
    }
}

const Menu = ({ customer, onLoginSuccess }) => {
    const [menuItems, setMenuItems] = useState([])
    const [isLoading, setIsLoading] = useState(true)
    const [loadError, setLoadError] = useState(false)
    const [selectedCategory, setSelectedCategory] = useState(ALL_CATEGORIES)
    const [selectedItem, setSelectedItem] = useState(null)
    const [isAuthOpen, setIsAuthOpen] = useState(false)

    // load the flavors from FastAPI once, when the Menu page first appears.
    // switching categories or opening details reuses this data instead of fetching again.
    useEffect(() => {
        // if the page closes before the request finishes, ignore the late response
        let ignore = false

        fetch('/api/flavors')
            .then((response) => {
                if (!response.ok) throw new Error(`Request failed with status ${response.status}`)
                return response.json()
            })
            .then((flavors) => {
                if (!ignore) setMenuItems(flavors.map(toMenuItem))
            })
            .catch((error) => {
                console.error('Could not load flavors:', error)
                if (!ignore) setLoadError(true)
            })
            .finally(() => {
                if (!ignore) setIsLoading(false)
            })

        return () => {
            ignore = true
        }
    }, [])

    // build the category buttons from the categories the flavors actually use (no duplicates, A-Z)
    const categoryNames = [...new Set(menuItems.map((item) => item.category))].sort()
    const categories = [
        { name: ALL_CATEGORIES, icon: '🍦' },
        ...categoryNames.map((name) => ({ name, icon: '🍨' })),
    ]

    // filter the flavors we already have; no new API request is needed
    const visibleItems =
        selectedCategory === ALL_CATEGORIES
            ? menuItems
            : menuItems.filter((item) => item.category === selectedCategory)

    // unauthenticated customers are asked to log in / sign up first.
    // eslint-disable-next-line no-unused-vars -- item/quantity are used once the cart API exists
    function handleAddToCart(item, quantity) {
        if (!customer) {
            setIsAuthOpen(true)
            return
        }
        //TODO add `quantity` of `item` to the cart once the cart API exists.
        //TODO Nothing is actually added yet; do not show a success message until it is.
    }

    // useCallback keeps these stable so the modal's Escape listener isn't re-attached every render
    const closeDetails = useCallback(() => setSelectedItem(null), [])
    const closeAuth = useCallback(() => setIsAuthOpen(false), [])

    // choose what to show below the heading: a status message, or the flavors
    let content
    if (isLoading) {
        content = <p className="empty-message">Loading flavors...</p>
    } else if (loadError) {
        content = <p className="empty-message">Sorry, we couldn't load our flavors right now. Please try again later.</p>
    } else if (menuItems.length === 0) {
        content = <p className="empty-message">No flavors are available right now. Please check back soon!</p>
    } else {
        content = (
            <>
                <CategoryNav
                    categories={categories}
                    selectedCategory={selectedCategory}
                    onSelectCategory={setSelectedCategory}
                />

                <div className="item-grid">
                    {visibleItems.map((item) => (
                        <ItemCard key={item.id} item={item} onSelect={setSelectedItem} onAddToCart={handleAddToCart} />
                    ))}
                </div>

                {visibleItems.length === 0 && <p className="empty-message">No flavors in this category yet.</p>}
            </>
        )
    }

    return (
        <section className="menu-page">
            <div className="page-heading">
                <h1 className="page-title">Our Menu</h1>
                <p className="page-subtitle">Hand-scooped flavors to brighten your day!</p>
            </div>

            {content}

            {selectedItem && <ItemDetails item={selectedItem} onClose={closeDetails} />}
            {isAuthOpen && <AuthUser onClose={closeAuth} onLoginSuccess={onLoginSuccess} />}
        </section>
    )
}

export default Menu
