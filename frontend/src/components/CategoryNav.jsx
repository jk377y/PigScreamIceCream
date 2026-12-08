// one button per category; the Menu page builds the list from the flavors in the database
// and filters the flavor cards when a button is selected
const CategoryNav = ({ categories, selectedCategory, onSelectCategory }) => {
    return (
        <nav className="category-nav" aria-label="Flavor categories">
            {categories.map((category) => (
                <button
                    key={category.name}
                    type="button"
                    className={`category-btn ${selectedCategory === category.name ? 'active' : ''}`}
                    onClick={() => onSelectCategory(category.name)}
                    aria-pressed={selectedCategory === category.name}
                >
                    <span className="category-icon" aria-hidden="true">{category.icon}</span>
                    {category.name}
                </button>
            ))}
        </nav>
    )
}

export default CategoryNav
