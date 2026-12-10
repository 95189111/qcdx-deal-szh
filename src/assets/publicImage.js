export function publicImage(path) {
  return path?.startsWith('/images/') ? import.meta.env.BASE_URL + path.slice(1) : path
}
