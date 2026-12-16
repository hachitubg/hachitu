// Rendered in index.html so slow JavaScript requests never expose an empty shell.
export function finishSplash() {
  const splash = document.getElementById('splash')
  if (!splash) return
  splash.classList.add('done')
  window.setTimeout(() => splash.remove(), 250)
}

export function failSplash() {
  const splash = document.getElementById('splash')
  const message = splash?.querySelector('small')
  if (!splash || !message) return
  splash.classList.add('retry')
  message.textContent = 'Không thể tải trang. Kiểm tra kết nối và thử lại.'
}
