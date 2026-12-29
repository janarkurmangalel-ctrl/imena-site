const leadDialog = document.querySelector('#lead-dialog');
const resumeDialog = document.querySelector('#resume-dialog');
const serviceField = document.querySelector('#service-field');
const leadForm = document.querySelector('#lead-form');
const formNote = document.querySelector('#form-note');
const resumeForm = document.querySelector('#resume-form');
const resumeNote = document.querySelector('#resume-note');
const menuToggle = document.querySelector('.js-menu-toggle');
const siteNavigation = document.querySelector('#site-navigation');
const recruitingFields = document.querySelector('#recruiting-fields');
const staffFields = document.querySelector('#staff-fields');
const staffInput = staffFields?.querySelector('input');
const resumeDetails = document.querySelector('#resume-details');
const vacancySelect = document.querySelector('#vacancy-select');
const vacancyCustom = document.querySelector('#vacancy-custom');
const vacancyInput = document.querySelector('#vacancy-input');

function syncVacancyFields() {
  const active = serviceField.value === 'Рекрутинг';
  const custom = vacancySelect.value === '__other';
  vacancySelect.disabled = !active;
  vacancySelect.required = active;
  vacancyCustom.hidden = !active || !custom;
  vacancyInput.disabled = !active;
  vacancyInput.required = active && custom;
  if (!custom) vacancyInput.value = vacancySelect.value;
}
function setVacancy(value) {
  const clean = (value || '').trim().slice(0,150);
  const known = Array.from(vacancySelect.options).some(option => option.value === clean && option.value !== '__other');
  vacancySelect.value = known ? clean : (clean ? '__other' : '');
  vacancyInput.value = clean;
  syncVacancyFields();
}
vacancySelect.addEventListener('change', () => {
  if (vacancySelect.value === '__other') vacancyInput.value = '';
  syncVacancyFields();
  if (vacancySelect.value === '__other') vacancyInput.focus();
});

function syncRecruitingFields() {
  const outsourcing = serviceField.value === 'Кадровый аутсорсинг';
  if (staffFields && staffInput) {
    staffFields.hidden = !outsourcing;
    staffInput.disabled = !outsourcing;
    staffInput.required = outsourcing;
  }
  const recruitment = serviceField.value === 'Рекрутинг';
  recruitingFields.hidden = !recruitment;
  recruitingFields.querySelectorAll('input').forEach((input) => {
    input.disabled = !recruitment;
  });
  syncVacancyFields();
}

serviceField.addEventListener('change', syncRecruitingFields);
syncRecruitingFields();

function closeSiteMenu() {
  siteNavigation.classList.remove('is-open');
  menuToggle.setAttribute('aria-expanded', 'false');
  menuToggle.textContent = 'Меню';
}

menuToggle.addEventListener('click', () => {
  const isOpen = menuToggle.getAttribute('aria-expanded') === 'true';
  if (isOpen) {
    closeSiteMenu();
  } else {
    siteNavigation.classList.add('is-open');
    menuToggle.setAttribute('aria-expanded', 'true');
    menuToggle.textContent = 'Закрыть';
  }
});

siteNavigation.querySelectorAll('a').forEach((link) => {
  link.addEventListener('click', closeSiteMenu);
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') closeSiteMenu();
});

window.addEventListener('resize', () => {
  if (window.innerWidth > 1150) closeSiteMenu();
});

document.querySelectorAll('.js-open-form').forEach((button) => {
  button.addEventListener('click', () => {
    serviceField.value = button.dataset.service || 'Другая задача / консультация';
    syncRecruitingFields();
    leadDialog.showModal();
    window.imenaTrack?.('lead_open', {source: 'homepage'});
  });
});

const requestParams = new URLSearchParams(window.location.search);
const requestedService = requestParams.get('service');
const requestedVacancy = requestParams.get('vacancy');
const sourceTags = Object.fromEntries(
  ['utm_source', 'utm_medium', 'utm_campaign']
    .map((key) => [key, requestParams.get(key)])
    .filter(([, value]) => value)
);
if (requestParams.get('request') === '1') {
  const matchingOption = Array.from(serviceField.options).find((option) => option.value === requestedService);
  if (matchingOption) serviceField.value = matchingOption.value;
  syncRecruitingFields();
  if (serviceField.value === 'Рекрутинг' && requestedVacancy) {
    setVacancy(requestedVacancy);
  }
  leadDialog.showModal();
} else if (requestParams.get('resume') === '1') {
  resumeDialog.showModal();
}

document.querySelectorAll('.js-open-resume').forEach((button) => {
  button.addEventListener('click', () => {
    resumeNote.textContent = '';
    resumeDialog.showModal();
  });
});

document.querySelectorAll('.dialog-close').forEach((button) => {
  button.addEventListener('click', () => button.closest('dialog').close());
});

document.querySelectorAll('dialog').forEach((dialog) => {
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });
});

leadForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const submitButton = leadForm.querySelector('button[type="submit"]');
  const originalButtonText = submitButton.textContent;
  submitButton.disabled = true;
  submitButton.textContent = 'Отправляем…';
  formNote.textContent = 'Отправляем заявку в Bitrix24…';
  formNote.style.color = '#d8ff00';

  try {
    const response = await fetch('/api/lead', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...Object.fromEntries(new FormData(leadForm)), ...sourceTags })
    });
    const result = await response.json();
    if (!response.ok || !result.ok) throw new Error(result.message || 'Не удалось отправить заявку.');

    window.imenaTrack?.('lead_success', {service: serviceField.value});
    formNote.textContent = result.message || 'Заявка отправлена в Bitrix24.';
    formNote.style.color = '#d8ff00';
    leadForm.reset();
    syncRecruitingFields();
    setTimeout(() => leadDialog.close(), 1800);
  } catch (error) {
    formNote.textContent = error.message || 'Не удалось отправить заявку. Попробуйте ещё раз.';
    formNote.style.color = '#ff7a7a';
  } finally {
    submitButton.disabled = false;
    submitButton.textContent = originalButtonText;
  }
});

resumeForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const submitButton = resumeForm.querySelector('button[type="submit"]');
  submitButton.disabled = true;
  submitButton.textContent = 'Обрабатываем…';
  resumeNote.textContent = 'Читаем резюме и создаём карточку кандидата. Это может занять до минуты.';
  resumeNote.style.color = '#d8ff00';

  try {
    const submission = new FormData(resumeForm);
    for (const [key, value] of Object.entries(sourceTags)) submission.set(key, value);
    const response = await fetch('/api/resume', {
      method: 'POST',
      body: submission
    });
    const result = await response.json();
    if (!response.ok || !result.ok) {
      if (Array.isArray(result.missingFields) && result.missingFields.length) {
        const firstField = resumeForm.elements.namedItem(result.missingFields[0]);
        resumeDetails.open = true;
        if (firstField) firstField.focus();
      }
      throw new Error(result.message || 'Не удалось загрузить резюме.');
    }

    resumeNote.textContent = result.message;
    resumeNote.style.color = '#d8ff00';
    resumeForm.reset();
    resumeDetails.open = false;
    submitButton.textContent = 'Резюме отправлено';
    const closeTimer = setTimeout(() => resumeDialog.close(), 1800);
    resumeDialog.addEventListener('close', () => {
      clearTimeout(closeTimer);
      submitButton.disabled = false;
      submitButton.textContent = 'Отправить резюме';
    }, { once: true });
  } catch (error) {
    resumeNote.textContent = error.message || 'Не удалось загрузить резюме. Попробуйте ещё раз.';
    resumeNote.style.color = '#ff7a7a';
    submitButton.textContent = 'Отправить резюме';
    submitButton.disabled = false;
  }
});


const revealSelectors = [
  '.trusted-heading',
  '.problems > .section-number',
  '.problems .section-heading',
  '.problem-grid article',
  '.services .section-heading',
  '.service-list .service-row',
  '.working-path > .section-number',
  '.working-path .section-heading',
  '.path-list article',
  '.case-study > .section-number',
  '.case-study .section-heading',
  '.case-card',
  '.case-cta',
  '.recruiting > .section-number',
  '.recruiting-title > *',
  '.position-band',
  '.process > div',
  '.approach .section-heading',
  '.principles article',
  '.founder-section > .section-number',
  '.founder-grid > *',
  '.candidate-section > .section-number',
  '.candidate-grid > *',
  '.cta > *',
  'footer > *'
];

const staggerSelectors = [
  '.problem-grid article',
  '.service-list .service-row',
  '.path-list article',
  '.process > div',
  '.principles article'
];

if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  document.documentElement.classList.add('has-scroll-motion');

  revealSelectors.forEach((selector) => {
    document.querySelectorAll(selector).forEach((element) => {
      element.classList.add('scroll-reveal');
    });
  });

  staggerSelectors.forEach((selector) => {
    document.querySelectorAll(selector).forEach((element, index) => {
      element.style.setProperty('--reveal-delay', Math.min(index * 65, 260) + 'ms');
    });
  });

  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    });
  }, {
    threshold: 0.12,
    rootMargin: '0px 0px -36px 0px'
  });

  document.querySelectorAll('.scroll-reveal').forEach((element) => {
    revealObserver.observe(element);
  });
}
