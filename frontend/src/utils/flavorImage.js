// Flavor images live in frontend/public/ice-cream-images and are copied as-is into the build,
// so they are served from the site root both by the Vite dev server and by S3/CloudFront.
const FLAVOR_IMAGE_DIR = 'ice-cream-images/'

// Build the public URL for a flavor's image from its image_filename (as stored in PostgreSQL).
// Filenames contain spaces, so they are URL-encoded. Returns null when there is no filename,
// letting the caller show its fallback icon instead.
export function getFlavorImageUrl(imageFilename) {
    if (!imageFilename) return null
    return `${import.meta.env.BASE_URL}${FLAVOR_IMAGE_DIR}${encodeURIComponent(imageFilename)}`
}
