// Commercial submissions must only reach the new IMENA CRM.
function getBitrixWebhook() {
  for (const value of [
    process.env.BITRIX_LEAD_WEBHOOK,
    process.env.TELEGRAM_BITRIX_WEBHOOK,
    process.env.BITRIX_WEBHOOK,
    process.env.BITRIX_WEBHOOK_URL
  ]) {
    try {
      const url = new URL(String(value || '').trim());
      if (
        url.protocol === 'https:' && url.hostname.toLowerCase() === 'imena1.bitrix24.kz' &&
        !url.port && !url.username && !url.password && !url.search && !url.hash &&
        /^\/rest\/\d+\/[a-z0-9_-]+\/?$/i.test(url.pathname)
      ) return url.href.replace(/\/+$/, '');
    } catch {}
  }
  return '';
}

function reply(res, status, payload) {
  return res.status(status).setHeader('Cache-Control', 'no-store').json(payload);
}

function clean(value, max = 250) {
  return String(value || '').replace(/\s+/g, ' ').trim().slice(0, max);
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return reply(res, 405, { ok: false, message: 'Метод не поддерживается.' });
  }

  const webhook = getBitrixWebhook();
  if (!webhook) {
    return reply(res, 503, { ok: false, message: 'Интеграция с Bitrix24 не настроена.' });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
    const name = clean(body.name, 100);
    const surname = clean(body.surname, 100);
    const position = clean(body.position, 150);
    const company = clean(body.company, 150);
    const phone = clean(body.phone, 50);
    const service = clean(body.service, 180);
    const consent = clean(body.consent, 10);
    const staffCount = clean(body.staff_count, 20);
    const businessTask = clean(body.business_task, 600);
    const isOutsourcing = service === 'Кадровый аутсорсинг';
    const vacancy = clean(body.vacancy, 150);
    const city = clean(body.city, 100);
    const campaign = ['utm_source', 'utm_medium', 'utm_campaign']
      .map((key) => clean(body[key], 100))
      .filter(Boolean)
      .join(' / ');
    const assessment = body.assessment && typeof body.assessment === 'object' ? body.assessment : null;
    const assessmentScore = Number(assessment?.score);
    const assessmentLevel = clean(assessment?.level, 80);
    const assessmentPriorities = clean(assessment?.priorities, 700);
    const assessmentRecommendation = clean(assessment?.recommendation, 900);
    const email = clean(body.email, 180);
    const assessmentAnswers = Array.isArray(assessment?.answers)
      ? assessment.answers.slice(0, 42).map((item) => clean(item, 220)).filter(Boolean)
      : [];
    const isAssessment = service === 'Диагностика зрелости бизнеса: люди, процессы, технологии и ИИ';
    const hrAnswers = body.hr_diagnostic;
    const isHrDiagnostic = service === 'HR-консалтинг' && hrAnswers !== undefined;
    const hrDimensions = [{"title":"Стратегия и цели","qs":["Цели бизнеса переведены в конкретные задачи подразделений.","Руководители понимают, какие результаты ждёт от них собственник.","План численности и компетенций связан с планами роста бизнеса."]},{"title":"Структура и ответственность","qs":["У ключевых ролей есть понятные зоны ответственности и полномочия.","Решения принимаются на нужном уровне без постоянного согласования с собственником.","Нет регулярного дублирования функций и конфликтов между подразделениями."]},{"title":"Команда и компетенции","qs":["Есть чёткие критерии подбора для ключевых должностей.","Новые сотрудники проходят адаптацию с понятными результатами.","Руководители регулярно работают с дефицитом компетенций и преемственностью."]},{"title":"Эффективность и ФОТ","qs":["Результативность ключевых ролей измеряется конкретными показателями.","Руководители знают затраты на персонал и связь ФОТ с результатами бизнеса.","Мотивация стимулирует нужные бизнесу результаты, а не просто выполнение действий."]},{"title":"Лидерство и изменения","qs":["Руководители регулярно обсуждают результаты и обратную связь с сотрудниками.","Изменения имеют ответственного, сроки, ресурсы и критерии успеха.","После внедрения изменений команда закрепляет новые правила работы и проверяет эффект."]}];
    const hrChoices = ["Нет / не выполняется","Есть эпизодически","Работает частично","Работает регулярно"];
    if (isHrDiagnostic && (!Array.isArray(hrAnswers) || hrAnswers.length !== 15 || hrAnswers.some(v => !Number.isInteger(v) || v < 0 || v > 3) || !/^\d+$/.test(staffCount) || Number(staffCount) < 1 || Number(staffCount) > 1000000 || !company)) {
      return reply(res, 400, { ok: false, message: 'Завершите HR-диагностику, укажите компанию и численность штата.' });
    }
    const hrTotal = isHrDiagnostic ? Math.round(hrAnswers.reduce((acc, v) => acc + v, 0) / 45 * 100) : null;
    const hrComment = isHrDiagnostic ? [
      'HR-ПУЛЬС БИЗНЕСА — первичная самооценка ИМЕНА',
      'Общий результат: ' + hrTotal + '/100',
      'Численность штата: ' + staffCount,
      ...hrDimensions.flatMap((d,i) => [
        d.title + ': ' + Math.round(hrAnswers.slice(i*3,i*3+3).reduce((acc,v)=>acc+v,0)/9*100) + '%',
        ...d.qs.map((q,j)=>'• ' + q + ' — ' + hrChoices[hrAnswers[i*3+j]])
      ])
    ].join('\n').slice(0,6000) : '';

    if (!name || !phone || !['on', 'yes'].includes(consent)) {
      return reply(res, 400, { ok: false, message: 'Заполните имя, телефон и подтвердите согласие.' });
    }
    if (isOutsourcing && staffCount && (!/^\d+$/.test(staffCount) || Number(staffCount) > 1000000)) {
      return reply(res, 400, { ok: false, message: 'Укажите корректное количество сотрудников в штате.' });
    }
    if (isAssessment && (!position || !company)) {
      return reply(res, 400, { ok: false, message: 'Укажите компанию и должность для получения результата.' });
    }
    if (isAssessment && (!assessment || !Number.isInteger(assessmentScore) || assessmentScore < 0 || assessmentScore > 100 || !assessmentLevel || !assessmentRecommendation || (!email || email.indexOf('@') < 1 || email.lastIndexOf('.') < email.indexOf('@') + 2 || email.lastIndexOf('.') === email.length - 1 || email.includes(' ')) || assessmentAnswers.length !== 42)) {
      return reply(res, 400, { ok: false, message: 'Проверьте e-mail и завершите диагностику перед отправкой.' });
    }

    const assessmentComment = isAssessment
      ? [
          'ДИАГНОСТИКА ЗРЕЛОСТИ БИЗНЕСА',
          `Итог: ${assessmentScore}/100 — ${assessmentLevel}`,
          `Приоритетные направления: ${assessmentPriorities || 'не определены'}`,
          `Следующий шаг: ${assessmentRecommendation}`,
          'Критерии (выполняется / пока нет):',
          ...assessmentAnswers.map((item) => `• ${item}`)
        ].join('\\n').slice(0, 6000)
      : '';
    const leadTitle = isAssessment
      ? `Диагностика зрелости: ${company || name} — ${assessmentScore}/100`
      : `Заявка с сайта ИМЕНА: ${service || 'Консультация'}`;

    const recruitingNote = [
      vacancy && `Вакансия: ${vacancy}`,
      city && `Город вакансии: ${city}`
    ].filter(Boolean).join('\n');

    const staffNote = isOutsourcing && staffCount ? `Количество сотрудников в штате: ${Number(staffCount)}` : '';
    const leadComment = [assessmentComment || hrComment || recruitingNote, staffNote, businessTask && `Задача бизнеса: ${businessTask}`].filter(Boolean).join('\n');

    const fields = {
      TITLE: leadTitle.slice(0, 200),
      NAME: name,
      LAST_NAME: surname,
      POST: position,
      COMPANY_TITLE: company,
      PHONE: [{ VALUE: phone, VALUE_TYPE: 'WORK' }],
      ...(email ? { EMAIL: [{ VALUE: email, VALUE_TYPE: 'WORK' }] } : {}),
      SOURCE_ID: 'WEB',
      SOURCE_DESCRIPTION: `Заявка через imena.kz. Услуга: ${service || 'Консультация'}${campaign ? `. Кампания: ${campaign}` : ''}`,
      ...(leadComment ? { COMMENTS: leadComment } : {}),
      OPENED: 'N'
    };
    const response = await fetch(`${webhook}/crm.lead.add.json`, {
      method: 'POST',
      redirect: 'error',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fields })
    });
    const result = await response.json();

    if (!response.ok || result.error || !result.result) {
      console.error('Bitrix lead creation failed', result.error || response.status);
      return reply(res, 502, { ok: false, message: 'Bitrix24 не принял заявку. Проверьте настройки интеграции.' });
    }

    let emailSent = false;
    if (isAssessment) {
      try {
        const description = [
          `Здравствуйте, ${name}!`,
          '',
          'Вы прошли диагностику зрелости бизнеса «ИМЕНА».',
          `Ваш результат: ${assessmentScore}/100 — ${assessmentLevel}.`,
          `Зоны внимания: ${assessmentPriorities}.`,
          `Рекомендуемый следующий шаг: ${assessmentRecommendation}`,
          '',
          'Это первичная самооценка, а не аудит. Чтобы обсудить результат и подходящий формат работы, ответьте на это письмо или дождитесь звонка Жанары Курмангаликызы.',
          '',
          'ИМЕНА · Цифровая трансформация, HR и развитие бизнеса',
          'https://imena.kz/assessment/'
        ].join('\\n');
        const emailResponse = await fetch(`${webhook}/crm.activity.add.json`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            fields: {
              SUBJECT: 'Ваш результат диагностики зрелости бизнеса — ИМЕНА',
              DESCRIPTION: description,
              DESCRIPTION_TYPE: 1,
              COMPLETED: 'Y',
              DIRECTION: 2,
              OWNER_ID: result.result,
              OWNER_TYPE_ID: 1,
              TYPE_ID: 4,
              COMMUNICATIONS: [{
                VALUE: email,
                ENTITY_ID: result.result,
                ENTITY_TYPE_ID: 1
              }],
              START_TIME: new Date().toISOString(),
              END_TIME: new Date(Date.now() + 5 * 60 * 1000).toISOString()
            }
          })
        });
        const emailResult = await emailResponse.json();
        if (emailResponse.ok && !emailResult.error && emailResult.result) {
          emailSent = true;
        } else {
          console.error('Assessment result email failed', emailResult.error || emailResponse.status);
        }
      } catch (emailError) {
        console.error('Assessment result email failed', emailError.message);
      }
    }

    console.log('website lead created', { leadId: result.result, assessmentEmailSent: emailSent });
    return reply(res, 200, {
      ok: true,
      id: result.result,
      emailSent,
      message: !isAssessment
        ? 'Спасибо! Заявка принята. Мы свяжемся с вами для согласования консультации.'
        : emailSent
          ? 'Заявка сохранена в Bitrix24, результат отправлен на e-mail.'
          : 'Заявка сохранена в Bitrix24. Автоматическая отправка письма не подтверждена.'
    });
  } catch (error) {
    console.error('Website lead submission failed', error.message);
    return reply(res, 500, { ok: false, message: 'Не удалось отправить заявку. Попробуйте ещё раз.' });
  }
};
