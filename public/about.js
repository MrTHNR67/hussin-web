const articles = { ar: document.getElementById('about-ar'), en: document.getElementById('about-en') };
document.querySelectorAll('[data-language]').forEach((button) => button.addEventListener('click', () => {
  const language = button.dataset.language;
  Object.entries(articles).forEach(([key, article]) => { article.hidden = key !== language; });
  document.documentElement.lang = language;
  document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
  document.querySelectorAll('[data-language]').forEach((item) => item.setAttribute('aria-pressed', String(item === button)));
  document.getElementById('footer-privacy').textContent = language === 'ar' ? 'سياسة الخصوصية' : 'Privacy policy';
  document.getElementById('footer-app').textContent = language === 'ar' ? 'فتح سياج' : 'Open Siyaj';
}));
