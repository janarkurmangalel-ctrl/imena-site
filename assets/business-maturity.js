const principles = [
  {
    title: 'Стратегия, структура и ответственность',
    description: 'Оцените, насколько цели бизнеса переведены в понятную структуру, роли и управленческие решения.',
    question: 'Кто отвечает за результат и как работа компании связана с её приоритетами?',
    items: [
      'Стратегические приоритеты компании сформулированы и понятны руководителям.',
      'Организационная структура соответствует текущим задачам и масштабу бизнеса.',
      'Для ключевых ролей определены зоны ответственности и ожидаемые результаты.',
      'Полномочия и порядок принятия решений понятны сотрудникам.',
      'Цели подразделений связаны с целями компании.',
      'По основным процессам назначены владельцы, отвечающие за результат целиком.',
      'Регулярные встречи руководителей помогают отслеживать задачи, риски и решения.',
      'Структура и распределение ответственности пересматриваются при изменении бизнеса.'
    ]
  },
  {
    title: 'HR-система и человеческий потенциал',
    description: 'Здесь оцениваются подбор, адаптация, развитие, мотивация, эффективность и соответствие ресурсов задачам бизнеса.',
    question: 'Помогает ли управление людьми достигать бизнес-результатов и разумно использовать ФОТ?',
    items: [
      'Планирование численности и компетенций опирается на планы бизнеса.',
      'Критерии подбора связаны с требованиями должности и ожидаемым результатом.',
      'Новые сотрудники проходят структурированную адаптацию с понятными целями.',
      'Для сотрудников определены измеримые цели и показатели результата.',
      'Результаты и компетенции сотрудников регулярно обсуждаются с руководителями.',
      'Обучение направлено на реальные задачи и дефицит компетенций.',
      'Система оплаты, грейдов и мотивации связана с ценностью ролей и результатами.',
      'Показатели текучести, подбора, производительности и ФОТ доступны для решений.'
    ]
  },
  {
    title: 'Бизнес-процессы, цифровые системы и Bitrix24',
    description: 'Проверьте, превращены ли процессы в управляемые сценарии, а цифровые инструменты помогают работать без потерь.',
    question: 'Может ли команда проследить путь задачи или клиента от начала до результата?',
    items: [
      'Ключевые сквозные процессы описаны от первого шага до ожидаемого результата.',
      'Для этапов процессов установлены ответственные, сроки и правила передачи работы.',
      'Обращения и история взаимодействия с клиентами фиксируются в CRM.',
      'Заявки не зависят от личных чатов и таблиц отдельных сотрудников.',
      'Задачи, сроки и ответственные ведутся в общей рабочей системе.',
      'Документы и согласования проходят по понятному цифровому маршруту.',
      'CRM связана с ключевыми каналами обращений, почтой или телефонией там, где это нужно.',
      'Bitrix24 и учётные системы, включая 1С, связаны в необходимых для бизнеса сценариях.',
      'Одни и те же данные не приходится регулярно вручную вносить в несколько систем.'
    ]
  },
  {
    title: 'Данные, автоматизация и искусственный интеллект',
    description: 'Оцените качество данных, измеримость эффекта, повторяющиеся операции и готовность безопасно применять ИИ.',
    question: 'Используете ли вы технологии для ускорения работы и более точных решений?',
    items: [
      'Руководители регулярно видят ключевые показатели бизнеса в одном месте.',
      'Для показателей определены источники данных и ответственные за их качество.',
      'В компании отслеживаются задержки, потери, ошибки и узкие места процессов.',
      'Повторяющиеся действия автоматизированы там, где это даёт измеримый эффект.',
      'Определены практические задачи, в которых ИИ может помочь команде.',
      'Сотрудникам доступны согласованные ИИ-инструменты для рабочих задач.',
      'Для ИИ установлены правила, какие данные можно использовать и кому доступ к ним разрешён.',
      'Результаты работы ИИ проверяются сотрудниками перед важными решениями или отправкой клиенту.',
      'Эффект автоматизации и ИИ оценивается по времени, качеству, ошибкам или другим бизнес-показателям.'
    ]
  },
  {
    title: 'Изменения, вовлечённость и эффективность бизнеса',
    description: 'Цифровые и организационные изменения дают результат, когда у них есть владелец, ресурсы и принятие командой.',
    question: 'Умеет ли компания внедрять новые правила работы и закреплять результат?',
    items: [
      'У ключевых проектов трансформации есть спонсор из числа руководителей.',
      'У компании есть приоритетный план изменений с этапами и ожидаемым эффектом.',
      'Для инициатив определены владельцы, ресурсы и критерии результата.',
      'Сотрудники понимают, зачем меняются процессы и что изменится в их работе.',
      'Команда участвует в проектировании новых процессов и проверяет их до запуска.',
      'Сотрудников обучают новым инструментам и правилам на практических задачах.',
      'После запуска собирается обратная связь и устраняются барьеры использования.',
      'Компания регулярно оценивает эффект изменений и масштабирует работающие решения.'
    ]
  }
];

// Independent, optional lifecycle self-selection. It never changes the 42-criterion score.
const lifecycleRoutes = {
  infancy: { title:'Младенчество', insight:'Закрепите базовые правила и снизьте зависимость от ежедневного участия собственника.', label:'Кадровый аутсорсинг', url:'/services/hr-outsourcing/' },
  growth: { title:'Бурный рост', insight:'Усильте команду и не дайте росту оборота обернуться потерей качества и контроля.', label:'Подбор персонала', url:'/services/recruiting/' },
  adolescence: { title:'Юность', insight:'Распределите ответственность, стандартизируйте процессы и настройте цифровые инструменты.', label:'Цифровая трансформация', url:'/services/business-digital-transformation/' },
  prime: { title:'Расцвет', insight:'Сохраняйте гибкость, укрепляйте команду и масштабируйте только те практики, которые дают результат.', label:'HR-бренд', url:'/services/employer-brand/', secondaryLabel:'Цифровая трансформация', secondaryUrl:'/services/business-digital-transformation/' },
  aging: { title:'Старение', insight:'Начните с поиска узких мест, пересмотра процессов и восстановления эффективности команды.', label:'Цифровая трансформация', url:'/services/business-digital-transformation/', secondaryLabel:'Подбор персонала', secondaryUrl:'/services/recruiting/' }
};
let lifecycleSelection = null;
const lifecycleOptions = document.querySelector('#lifecycle-options');
function updateLifecycleSummary() {
  const summary = document.querySelector('#assessment-lifecycle-summary');
  summary.hidden = !lifecycleSelection;
  document.querySelector('#assessment-lifecycle-text').textContent = lifecycleSelection ? lifecycleSelection.title + ' (по самооценке). ' + lifecycleSelection.insight : '';
}
if (lifecycleOptions) {
  const clear = document.querySelector('#lifecycle-clear');
  const panel = document.querySelector('#lifecycle-result');
  const secondaryWrap = document.querySelector('#lifecycle-secondary-wrap');
  lifecycleOptions.addEventListener('change', (event) => {
    if (event.target.name !== 'lifecycle-stage') return;
    lifecycleSelection = lifecycleRoutes[event.target.value] || null;
    if (!lifecycleSelection) return;
    document.querySelector('#lifecycle-insight').textContent = lifecycleSelection.insight;
    const link = document.querySelector('#lifecycle-service');
    link.href = lifecycleSelection.url;
    link.textContent = lifecycleSelection.label + ' ↗';
    secondaryWrap.hidden = !lifecycleSelection.secondaryUrl;
    if (lifecycleSelection.secondaryUrl) {
      const secondary = document.querySelector('#lifecycle-secondary');
      secondary.href = lifecycleSelection.secondaryUrl;
      secondary.textContent = lifecycleSelection.secondaryLabel + ' ↗';
    }
    panel.hidden = false;
    clear.hidden = false;
    updateLifecycleSummary();
  });
  clear.addEventListener('click', () => {
    lifecycleOptions.querySelectorAll('input[type="radio"]').forEach(input => { input.checked = false; });
    lifecycleSelection = null;
    panel.hidden = true;
    clear.hidden = true;
    updateLifecycleSummary();
  });
}

const form = document.querySelector('#assessment-lead-form');
const principlesNode = document.querySelector('#assessment-principles');
const progress = document.querySelector('#assessment-progress');
const progressCount = document.querySelector('#assessment-progress-count');
const note = document.querySelector('#assessment-form-note');
const gate = document.querySelector('.assessment-gate');
const resultPanel = document.querySelector('#assessment-result');
const totalCriteria = principles.reduce((sum, principle) => sum + principle.items.length, 0);
const checked = Array.from({ length: principles.length }, () => new Set());

principlesNode.innerHTML = principles.map((principle, principleIndex) => `
  <fieldset class="assessment-principle" data-principle="${principleIndex}">
    <legend><span class="assessment-principle-title"><strong>${principleIndex + 1}. ${principle.title}</strong><span class="assessment-principle-count" data-count="${principleIndex}">0/${principle.items.length}</span></span></legend>
    <p class="assessment-principle-description">${principle.description}</p>
    <p class="assessment-principle-question">${principle.question}</p>
    <div class="assessment-items">
      ${principle.items.map((item, itemIndex) => {
        const code = `${principleIndex + 1}.${itemIndex + 1}`;
        return `<label class="assessment-item"><input type="checkbox" data-principle-index="${principleIndex}" data-item-index="${itemIndex}"><span><span class="assessment-item-code">${code}</span>${item}</span></label>`;
      }).join('')}
    </div>
  </fieldset>
`).join('');

principlesNode.addEventListener('change', (event) => {
  const input = event.target.closest('input[type="checkbox"][data-principle-index]');
  if (!input) return;
  const principleIndex = Number(input.dataset.principleIndex);
  const itemIndex = Number(input.dataset.itemIndex);
  if (input.checked) checked[principleIndex].add(itemIndex);
  else checked[principleIndex].delete(itemIndex);
  const done = checked[principleIndex].size;
  document.querySelector(`[data-count="${principleIndex}"]`).textContent = `${done}/${principles[principleIndex].items.length}`;
  const total = checked.reduce((sum, set) => sum + set.size, 0);
  progress.value = total;
  progressCount.textContent = `${total} из ${totalCriteria}`;
  progress.setAttribute('aria-valuenow', String(total));
  if (currentResult) renderResult(false);
});

function assess() {
  const dimensions = principles.map((principle, index) => {
    const implemented = checked[index].size;
    return {
      title: principle.title,
      percent: Math.round(implemented / principle.items.length * 100),
      implemented,
      total: principle.items.length
    };
  });
  const done = dimensions.reduce((sum, item) => sum + item.implemented, 0);
  const score = Math.round(done / totalCriteria * 100);
  const level = score < 20 ? {
    title: 'Старт',
    description: 'Многие управленческие и цифровые практики пока не закреплены. Это точка, с которой можно выстроить приоритеты и начать изменения без лишних затрат.'
  } : score < 40 ? {
    title: 'Фрагментарный уровень',
    description: 'Отдельные инструменты и практики уже есть, но они работают не как единая система. Возможности бизнеса могут теряться между людьми, процессами и данными.'
  } : score < 60 ? {
    title: 'Формирующийся уровень',
    description: 'Основа для системной работы уже есть. Следующий шаг — связать процессы, роли, данные и инструменты в общие управляемые сценарии.'
  } : score < 80 ? {
    title: 'Управляемый уровень',
    description: 'Большая часть практик работает регулярно. Можно усилить интеграции, качество управленческих данных, автоматизацию и принятие изменений командой.'
  } : {
    title: 'Интегрированный уровень',
    description: 'Люди, процессы и технологии в значительной степени связаны. Фокус — проверять эффект, совершенствовать сквозные процессы и безопасно масштабировать ИИ.'
  };
  const priorities = [...dimensions].sort((a, b) => a.percent - b.percent).slice(0, 2);
  const recommendationMap = {
    'Стратегия, структура и ответственность': 'Начните со стратегической или диагностической сессии: согласуйте приоритеты, оргструктуру, роли, показатели и управленческий ритм.',
    'HR-система и человеческий потенциал': 'Проведите диагностику HR-системы: свяжите подбор, адаптацию, компетенции, KPI, мотивацию и ФОТ с целями бизнеса.',
    'Бизнес-процессы, цифровые системы и Bitrix24': 'Выберите один критичный сквозной процесс и настройте его в Bitrix24: этапы, CRM, ответственных, задачи, интеграции и контроль результата.',
    'Данные, автоматизация и искусственный интеллект': 'Определите качество данных и повторяющиеся операции, выберите безопасный сценарий автоматизации или ИИ и заранее задайте метрику эффекта.',
    'Изменения, вовлечённость и эффективность бизнеса': 'Соберите план внедрения с владельцами, ресурсами и измеримыми критериями; подключите команду, обучение и регулярный контроль результата.'
  };
  return { score, level, dimensions, priorities, recommendation: recommendationMap[priorities[0].title], done };
}

const showResultButton = document.querySelector('#assessment-show-result');
let currentResult = null;

const reviewLink = document.querySelector('#assessment-review-link');
function renderResult(scroll = true) {
  currentResult = assess();
  document.querySelector('#assessment-result-level').textContent = `${currentResult.level.title} · ${currentResult.score}/100`;
  document.querySelector('#assessment-result-description').textContent = currentResult.level.description;
  document.querySelector('#assessment-result-score').textContent = currentResult.score;
  document.querySelector('#assessment-priorities').innerHTML = currentResult.priorities.map(item => `
    <article class="assessment-priority"><strong><span>${item.title}</span><span>${item.percent}%</span></strong><p>Отмечено ${item.implemented} из ${item.total} практик этого направления.</p></article>
  `).join('');
  document.querySelector('#assessment-recommendation').textContent = currentResult.recommendation;
  const routes = [
    { label: 'Кадровый аутсорсинг — отдельно оценить кадровые риски', url: '/services/hr-outsourcing/' },
    { label: 'Подбор персонала — усилить команду', url: '/services/recruiting/' },
    { label: 'Цифровая трансформация — систематизировать процессы', url: '/services/business-digital-transformation/' },
    { label: 'HR-бренд — привлекать и удерживать таланты', url: '/services/employer-brand/' },
    { label: 'Цифровая трансформация — масштабировать автоматизацию и ИИ', url: '/services/business-digital-transformation/' }
  ];
  const route = routes[Math.min(4, Math.floor(currentResult.score / 20))];
  const serviceLink = document.querySelector('#assessment-service-link');
  serviceLink.href = route.url;
  serviceLink.textContent = route.label + ' ↗';
  resultPanel.hidden = false;
  gate.hidden = false;
  showResultButton.disabled = true;
  showResultButton.textContent = 'Результат сформирован';
  if (reviewLink) reviewLink.href = '#assessment-lead-gate';
  if (scroll) resultPanel.scrollIntoView({ behavior: 'smooth', block: 'start' });
}
showResultButton.addEventListener('click', () => renderResult());

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!currentResult) {
    note.textContent = 'Сначала нажмите «Показать мой результат».';
    note.dataset.state = 'error';
    return;
  }
  if (!form.reportValidity()) return;
  const submit = form.querySelector('button[type="submit"]');
  const oldLabel = submit.textContent;
  submit.disabled = true;
  submit.textContent = 'Отправляем…';
  note.textContent = 'Сохраняем диагностику в CRM и отправляем результат на e-mail…';
  note.dataset.state = 'loading';
  const answers = principles.flatMap((principle, principleIndex) => principle.items.map((item, itemIndex) =>
    `${principleIndex + 1}.${itemIndex + 1} ${item}: ${checked[principleIndex].has(itemIndex) ? 'Выполняется' : 'Пока не отмечено'}`
  ));
  const prioritiesText = currentResult.priorities.map(item => `${item.title} — ${item.percent}%`).join('; ');
  const payload = {
    ...Object.fromEntries(new FormData(form)),
    service: 'Диагностика зрелости бизнеса: люди, процессы, технологии и ИИ',
    assessment: {
      score: currentResult.score,
      level: currentResult.level.title,
      priorities: prioritiesText,
      recommendation: currentResult.recommendation + (lifecycleSelection ? ' Стадия развития (самооценка ИМЕНА): ' + lifecycleSelection.title + '. ' + lifecycleSelection.insight : ''),
      answers
    }
  };

  try {
    const response = await fetch('/api/lead', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const reply = await response.json();
    if (!response.ok || !reply.ok) throw new Error(reply.message || 'Не удалось отправить заявку.');
    note.dataset.state = reply.emailSent ? 'success' : 'email-warning';
    note.textContent = reply.emailSent
      ? 'Готово: результат отправлен на вашу почту, заявка и ответы сохранены в CRM. Менеджер «ИМЕНА» свяжется с вами.'
      : 'Заявка и ответы сохранены в CRM. Результат остаётся на экране, но письмо не отправилось автоматически. Менеджер «ИМЕНА» сможет связаться с вами по телефону.';
    submit.textContent = 'Заявка отправлена';
  } catch (error) {
    note.textContent = error.message || 'Не удалось отправить заявку. Попробуйте ещё раз.';
    note.dataset.state = 'error';
    submit.disabled = false;
    submit.textContent = oldLabel;
  }
});
