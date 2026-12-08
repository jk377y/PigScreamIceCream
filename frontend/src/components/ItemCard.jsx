import { useState } from 'react'
import placeholderImage from '../assets/placeholder-image.jpg'

const ItemCard = ({ item, onSelect, onAddToCart }) => {
    const [quantity, setQuantity] = useState(1)

    // remember which image URL failed to load, so we can switch to the placeholder
    const [failedImage, setFailedImage] = useState(null)

    // use the placeholder if the item has no image, or if its image failed to load
    const imageSrc = !item.image || failedImage === item.image ? placeholderImage : item.image

    function handleImageError() {
        // if the placeholder itself fails, do nothing (this stops an endless error loop)
        if (imageSrc === placeholderImage) return
        setFailedImage(item.image)
    }

    // let keyboard users open the details with Enter/Space when the card itself is focused
    function handleCardKeyDown(event) {
        if (event.target !== event.currentTarget) return
        if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault()
            onSelect(item)
        }
    }

    // clicks/keys inside the controls area should never open the details modal
    function stopCardClick(event) {
        event.stopPropagation()
    }

    return (
        <article
            className="item-card"
            onClick={() => onSelect(item)}
            onKeyDown={handleCardKeyDown}
            tabIndex={0}
            aria-label={`${item.name} - view details`}
        >
            <div className="item-card-image">
                <img src={imageSrc} alt={item.name} onError={handleImageError} />
                <span className="item-card-hint">Details</span>
            </div>

            <h3 className="item-card-banner">{item.name}</h3>

            <div className="item-card-controls" onClick={stopCardClick} onKeyDown={stopCardClick}>
                <div className="quantity-selector">
                    <button
                        type="button"
                        className="quantity-btn"
                        onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                        disabled={quantity <= 1}
                        aria-label={`Decrease ${item.name} quantity`}
                    >
                        −
                    </button>
                    <span className="quantity-value" aria-live="polite">{quantity}</span>
                    <button
                        type="button"
                        className="quantity-btn"
                        onClick={() => setQuantity((q) => q + 1)}
                        aria-label={`Increase ${item.name} quantity`}
                    >
                        +
                    </button>
                </div>
                <button type="button" className="add-to-cart-btn" onClick={() => onAddToCart(item, quantity)}>
                    Add to Cart
                </button>
            </div>
        </article>
    )
}

export default ItemCard
