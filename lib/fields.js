// Columns the admin API is allowed to write. Anything else in a request body is ignored.
export const CATEGORY_FIELDS = ['name', 'slug', 'description', 'image_url', 'sort_order'];

export const PRODUCT_FIELDS = [
  'category_id', 'name', 'slug', 'description', 'price', 'original_price',
  'image_url', 'images', 'stock_quantity', 'is_available', 'is_featured', 'tags', 'unit',
];
