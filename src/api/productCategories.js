export const productCategories = ['数码产品', '图书教材', '交通工具', '生活用品', '服饰鞋包']

export function filterProducts(products, { category, keyword } = {}) {
  const search = String(keyword || '').trim().toLocaleLowerCase()
  return products.filter(product => {
    const group = product.category === '数码配件' ? '数码产品' : product.category
    if (category && category !== '全部' && category !== group) return false
    return !search || [product.title, product.description].some(text =>
      text?.toLocaleLowerCase().includes(search)
    )
  })
}
