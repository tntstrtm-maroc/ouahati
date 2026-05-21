/** Returns the best available image URL for a product document. */
export function getProductImageUrl(product) {
  if (!product) return null;
  if (product.imageUrl) return product.imageUrl;
  if (product.image) return product.image;
  if (Array.isArray(product.images) && product.images.length > 0) {
    return product.images[0];
  }
  return null;
}

export function sortProductsByDate(products) {
  return [...products].sort((a, b) => {
    const aTime = a.createdAt?.toDate
      ? a.createdAt.toDate().getTime()
      : a.createdAt
        ? new Date(a.createdAt).getTime()
        : 0;
    const bTime = b.createdAt?.toDate
      ? b.createdAt.toDate().getTime()
      : b.createdAt
        ? new Date(b.createdAt).getTime()
        : 0;
    return bTime - aTime;
  });
}
