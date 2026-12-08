import { useState } from 'react'
import Modal from './Modal.jsx'
import placeholderImage from '../assets/placeholder-image.jpg'

// shows the full info for whichever flavor the Menu page has selected
const ItemDetails = ({ item, onClose }) => {
    // remember which image URL failed to load, so we can switch to the placeholder
    const [failedImage, setFailedImage] = useState(null)

    // use the placeholder if the item has no image, or if its image failed to load
    const imageSrc = !item.image || failedImage === item.image ? placeholderImage : item.image

    function handleImageError() {
        // if the placeholder itself fails, do nothing (this stops an endless error loop)
        if (imageSrc === placeholderImage) return
        setFailedImage(item.image)
    }

    return (
        <Modal onClose={onClose} labelledBy="item-details-title" className="item-details">
            <div className="item-details-image">
                <img src={imageSrc} alt={item.name} onError={handleImageError} />
            </div>

            <div className="item-details-info">
                <span className="item-details-category">
                    {item.category}
                    {/* only mention availability when it's something other than the usual "Available" (e.g. Seasonal) */}
                    {item.availability && item.availability !== 'Available' && ` · ${item.availability}`}
                </span>
                <h2 id="item-details-title" className="item-details-name">{item.name}</h2>
                <p className="item-details-description">{item.description}</p>

                <dl className="item-details-facts">
                    <div>
                        <dt>Serving Size</dt>
                        <dd>{item.servingSize}</dd>
                    </div>
                    <div>
                        <dt>Calories</dt>
                        <dd>{item.calories}</dd>
                    </div>
                    <div>
                        <dt>Fat</dt>
                        <dd>{item.fat}</dd>
                    </div>
                    <div>
                        <dt>Sugar</dt>
                        <dd>{item.sugar}</dd>
                    </div>
                    <div className="item-details-wide">
                        <dt>Ingredients</dt>
                        <dd>{item.ingredients || 'Not listed'}</dd>
                    </div>
                    <div className="item-details-allergens">
                        <dt>Allergens</dt>
                        {/* shown exactly as stored, so "possible" / "may contain" warnings keep their meaning */}
                        <dd>{item.allergens || 'None listed'}</dd>
                    </div>
                </dl>

                <p className="placeholder-note">
                    If you have a food allergy, please ask our staff before ordering.
                </p>
            </div>
        </Modal>
    )
}

export default ItemDetails
