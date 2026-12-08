document.getElementById('year').textContent = new Date().getFullYear();
const articles = { ar: document.getElementById('policy-ar'), en: document.getElementById('policy-en') };
document.querySelectorAll('[data-language]').forEach((button) => button.addEventListener('click', () => {
  const language = button.dataset.language;
  Object.entries(articles).forEach(([key, article]) => { article.hidden = key !== language; });
  document.documentElement.lang = language;
  document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
  document.querySelectorAll('[data-language]').forEach((item) => item.setAttribute('aria-pressed', String(item === button)));
}));
