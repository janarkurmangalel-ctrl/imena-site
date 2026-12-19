const fs = require('node:fs/promises');
const { createHash, createHmac, timingSafeEqual } = require('node:crypto');
const path = require('node:path');
const { formidable } = require('formidable');
const mammoth = require('mammoth');
const pdf = require('pdf-parse');

const MAX_FILE_SIZE = 4 * 1024 * 1024;
const ALLOWED_EXTENSIONS = new Set(['.pdf', '.docx']);
const TELEGRAM_EXTENSIONS = new Set([...ALLOWED_EXTENSIONS, '.doc', '.rtf', '.jpg', '.jpeg', '.png', '.webp']);
const TELEGRAM_ORIGIN = 'IMENA_TELEGRAM';
const TELEGRAM_FIELDS = {
  first_name: 'имя', last_name: 'фамилия', position: 'должность', city: 'город', phone: 'телефон'
};

function reply(res, status, payload) {
  res.status(status).setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(payload));
}

function clean(value, max = 500) {
  return String(value || '').replace(/\s+/g, ' ').trim().slice(0, max);
}

function normalized(value) {
  return clean(value).toLocaleLowerCase('ru-RU').replace(/ё/g, 'е');
}

async function extractText(file) {
  const buffer = await fs.readFile(file.filepath);
  const extension = path.extname(file.originalFilename || '').toLowerCase();

  if (extension === '.pdf') {
    const result = await pdf(buffer);
    return { buffer, text: result.text || '' };
  }

  if (extension === '.docx') {
    const result = await mammoth.extractRawText({ buffer });
    return { buffer, text: result.value || '' };
  }

  throw new Error('UNSUPPORTED_FILE');
}

function responseText(payload) {
  for (const item of payload.output || []) {
    for (const part of item.content || []) {
      if (part.type === 'output_text' && part.text) return part.text;
    }
  }
  return '';
}

function localResumeParse(text) {
  const rawText = String(text || '');
  const lines = rawText
    .split(/\r?\n/)
    .map((line) => clean(line, 1000))
    .filter(Boolean);

  const labeled = (pattern) => {
    const expression = new RegExp('^(?:' + pattern + ')\\s*[:—–-]\\s*(.+)$', 'i');
    for (const line of lines) {
      const match = line.match(expression);
      if (match && match[1]) return clean(match[1], 1000);
    }
    return '';
  };

  const emailMatch = rawText.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);
  const phoneMatches = rawText.match(/(?:\+?7|8)[\s(.-]*\d{3}[\s).-]*\d{3}[\s.-]*\d{2}[\s.-]*\d{2}/g) || [];
  const email = clean(emailMatch ? emailMatch[0] : '');
  const phone = clean(phoneMatches[0] || '');

  const explicitFirstName = labeled('имя|first name|given name');
  const explicitLastName = labeled('фамилия|surname|last name');
  let fullName = labeled('фио|полное имя|фамилия имя отчество|имя кандидата|full name|candidate name');
  if (!fullName) {
    const nameNoise = /резюме|curriculum|vitae|телефон|контакты|email|e-mail|город|должност|опыт|образование|навык|специализац|инженер|менеджер|директор|бухгалтер|специалист|руководител|experience|education|skills|contact/i;
    fullName = lines.slice(0, 35).find((line) => {
      if (nameNoise.test(line) || /\d|@|:/.test(line)) return false;
      const candidate = line.replace(/^[•*–-]\s*/, '').replace(/[,:;]+/g, ' ').trim();
      const words = candidate.split(/\s+/);
      return candidate.length >= 4 && candidate.length <= 100 && words.length >= 2 && words.length <= 4 &&
        words.every((word) => /^[А-ЯЁA-Z][А-ЯЁа-яёA-Za-z'’.-]*$/u.test(word));
    }) || '';
  }
  const nameParts = fullName.replace(/^[•*–-]\s*/, '').split(/\s+/).filter(Boolean);

  const experienceIndex = lines.findIndex((line) =>
    /^(?:опыт работы|опыт|work experience|employment history)\b/i.test(line)
  );
  const experienceLines = experienceIndex >= 0 ? lines.slice(experienceIndex + 1, experienceIndex + 16) : lines;
  const positionPattern = /(?:^|\s)(?:директор|руководител|начальник|заведующ|менеджер|специалист|инженер|бухгалтер|экономист|юрист|маркетолог|рекрутер|hr|программист|разработчик|аналитик|администратор|оператор|водитель|повар|технолог|мастер|супервайзер|координатор|ассистент|секретарь|кладовщик|логист|снабжен|продавец|кассир|механик|электрик|сварщик|архитектор|дизайнер|врач|преподавател|учител|консультант|аудитор|финансист|сметчик|прораб|строитель|диспетчер|эксперт|переводчик|экономист)\w*/i;
  const datePattern = /(?:19|20)\d{2}|настоящее время|по настоящее|январ|феврал|март|апрел|ма[йя]|июн|июл|август|сентябр|октябр|ноябр|декабр/i;

  const cleanPosition = (value) => clean(
    String(value || '')
      .split(/\s+\d[\d\s.,]*\s*(?:₸|тенге|руб|usd|eur)/i)[0]
      .split(/\s*\|\s*/)[0]
      .replace(/^(?:должность|позиция|профессия|position|job title)\s*[:—–-]\s*/i, ''),
    250
  );

  let position = cleanPosition(labeled('должность|позиция|желаемая должность|профессия|специальность|position|job title|role'));
  if (!position) {
    const specializationIndex = lines.findIndex((line) => /^специализац(?:ия|ии)\b/i.test(line));
    if (specializationIndex > 0) {
      const headline = cleanPosition(lines[specializationIndex - 1]);
      if (headline.length >= 3 && !/^(тип занятости|формат работы|занятость)\b/i.test(headline)) {
        position = headline;
      }
    }
  }
  if (!position) {
    const titleLine = experienceLines.find((line) =>
      positionPattern.test(line) &&
      !/обязанност|навык|резюме|ваканси|желаем|специализации/i.test(line) &&
      !datePattern.test(line) &&
      line.length <= 180
    ) || '';
    position = cleanPosition(titleLine);
  }

  let company = labeled('компания|место работы|работодатель|организация|company');
  if (!company) {
    company = experienceLines.find((line) =>
      /^(?:тоо|ао|ип|ооо|оао|зао|ргп|гкп|кгу|тд|тк|llp|ltd|inc\.?|company)(?:\s|$)/i.test(line) &&
      !positionPattern.test(line) &&
      !datePattern.test(line) &&
      line.length <= 180
    ) || '';
  }
  if (!company && position) {
    const positionIndex = experienceLines.indexOf(position);
    const previousLine = positionIndex > 0 ? experienceLines[positionIndex - 1] : '';
    if (previousLine && !datePattern.test(previousLine) && previousLine !== fullName && previousLine.length <= 180) {
      company = previousLine;
    }
  }

  let education = labeled('образование|education');
  if (!education) {
    const index = lines.findIndex((line) => /^образование\s*$/i.test(line));
    if (index >= 0) {
      education = lines.slice(index + 1, index + 4)
        .filter((line) => !/^(опыт работы|навыки|компетенции|языки|контакты)\b/i.test(line))
        .join(', ');
    }
  }

  let city = labeled('город|место проживания|проживание|city|location');
  if (!city) {
    const nameIndex = fullName ? lines.findIndex((line) => line.includes(fullName)) : -1;
    const contactIndex = lines.findIndex((line, index) =>
      index > Math.max(nameIndex, -1) && /^(?:контакты|contact information|contacts)\b/i.test(line)
    );
    const headerStart = nameIndex >= 0 ? nameIndex + 1 : 0;
    const headerEnd = contactIndex >= 0 ? contactIndex : Math.min(lines.length, headerStart + 14);
    const headerLines = lines.slice(headerStart, headerEnd);
    const knownCities = [
      'Алматы','Астана','Шымкент','Караганда','Актобе','Тараз','Павлодар','Усть-Каменогорск',
      'Семей','Костанай','Кызылорда','Атырау','Актау','Уральск','Петропавловск','Кокшетау',
      'Талдыкорган','Туркестан','Талгар','Экибастуз','Рудный','Жезказган','Темиртау','Кентау',
      'Конаев','Жанаозен','Байконур','Степногорск','Риддер','Балхаш','Сарань',
      'Москва','Санкт-Петербург','Новосибирск','Екатеринбург','Казань','Краснодар','Омск','Томск',
      'Минск','Ташкент','Бишкек'
    ];
    const localityPattern = /^[А-ЯЁA-Z][А-ЯЁа-яёA-Za-z'’ -]{1,39}?(?:\s*\([^)]*\))?,\s*(?:м\.|метро|не готов|готов|ready|not ready|willing|unwilling)/i;
    const locationLine = headerLines.find((line) =>
      /^г\.\s*[А-ЯЁA-Z]/i.test(line) || localityPattern.test(line)
    ) || '';
    const explicitLocation = locationLine.match(/^г\.\s*(.+)$/i) ||
      locationLine.match(/^([А-ЯЁA-Z][А-ЯЁа-яёA-Za-z'’ -]{1,39}?)(?:\s*\([^)]*\))?,/i);
    if (explicitLocation?.[1]) {
      city = clean(explicitLocation[1], 100);
    } else {
      const normalizedHeader = headerLines.map(normalized);
      const foundCity = knownCities.find((candidate) =>
        normalizedHeader.some((line) =>
          line === normalized(candidate) ||
          line.startsWith(normalized(candidate) + ',') ||
          line.startsWith(normalized(candidate) + ' (')
        )
      );
      if (foundCity) city = foundCity;
    }
  }

  return {
    last_name: explicitLastName || nameParts[0] || '',
    first_name: explicitFirstName || nameParts[1] || nameParts[0] || '',
    middle_name: nameParts.slice(2).join(' '),
    position: clean(position, 250),
    company: clean(company, 250),
    city: clean(city, 100),
    education: clean(education, 1000),
    phone,
    email
  };
}

// All resume imports use the dedicated webhook for the new portal.
function getBitrixWebhook() {
  return getResumeBitrixWebhook();
}

function isAuthenticatedTelegram(req) {
  const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
  if (!secret) return false;
  const received = Buffer.from(String(req.headers.authorization || ''));
  const proof = createHmac('sha256', secret).update('imena-resume-import-v1').digest('hex');
  const expected = Buffer.from('Bearer ' + proof);
  return received.length === expected.length && timingSafeEqual(received, expected);
}

function getResumeBitrixWebhook() {
  try {
    const root = new URL(String(process.env.TELEGRAM_BITRIX_WEBHOOK || '').trim());
    if (
      root.protocol !== 'https:' || root.hostname.toLowerCase() !== 'imena1.bitrix24.kz' ||
      root.port || root.username || root.password || root.search || root.hash ||
      !/^\/rest\/\d+\/[a-z0-9_-]+\/?$/i.test(root.pathname)
    ) return '';
    return root.href.replace(/\/+$/, '');
  } catch {
    return '';
  }
}

async function callBitrix(root, method, params = {}) {
  const response = await fetch(`${root}/${method}.json`, {
    method: 'POST',
    redirect: 'error',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params)
  });
  const payload = await response.json();
  if (!response.ok || payload.error) {
    throw new Error(`BITRIX_ERROR ${method}: ${payload.error_description || payload.error || response.status}`);
  }
  return payload.result;
}

function bitrix(method, params = {}) {
  return callBitrix(getBitrixWebhook(), method, params);
}

function findField(fields, matcher, requiredType) {
  for (const [code, meta] of Object.entries(fields || {})) {
    const labels = [meta.title, meta.formLabel, meta.listLabel, meta.filterLabel]
      .filter(Boolean)
      .map(normalized);
    if ((!requiredType || meta.type === requiredType) && labels.some(matcher)) return code;
  }
  return '';
}

function findCustomField(fields, matcher, allowedTypes = []) {
  for (const [code, meta] of Object.entries(fields || {})) {
    if (!/^UF_CRM_/i.test(code)) continue;
    const labels = [meta.title, meta.formLabel, meta.listLabel, meta.filterLabel]
      .filter(Boolean)
      .map(normalized);
    const typeAllowed = !allowedTypes.length || allowedTypes.includes(meta.type);
    if (typeAllowed && labels.some(matcher)) return code;
  }
  return '';
}

async function getContactConfiguration(request = bitrix, useLegacyFields = true) {
  const [statusRows, fieldResult] = await Promise.all([
    request('crm.status.list', { filter: { ENTITY_ID: 'CONTACT_TYPE' } }),
    request('crm.item.fields', { entityTypeId: 3, useOriginalUfNames: 'Y' })
  ]);

  const candidate = (statusRows || []).find((row) => normalized(row.NAME) === 'кандидат');
  if (!candidate) throw new Error('CANDIDATE_TYPE_NOT_FOUND');

  const fields = fieldResult.fields || fieldResult;
  const exactCity = findField(fields, (label) => label === 'город');
  const cityField = exactCity || findCustomField(fields, (label) => label.includes('город')) ||
    (useLegacyFields && fields.UF_CRM_1782804573 ? 'UF_CRM_1782804573' : '');
  const cityFieldType = fields[cityField]?.type || '';
  let cityItems = fields[cityField]?.items || [];

  if (cityField && !cityItems.length && (useLegacyFields || cityFieldType === 'enumeration')) {
    const legacyFields = await request('crm.contact.userfield.list', {
      filter: { FIELD_NAME: cityField }
    });
    const legacyCity = (legacyFields || []).find((field) => field.FIELD_NAME === cityField);
    cityItems = legacyCity?.LIST || [];
  }

  const cityOptions = Object.fromEntries(
    cityItems
      .map((item) => [
        normalized(item.VALUE || item.value || item.NAME || item.name),
        item.ID || item.id || item.VALUE_ID || item.valueId
      ])
      .filter(([label, id]) => label && id)
  );

  const resumeField = findCustomField(fields, (label) => label === 'резюме', ['file']) ||
    findCustomField(fields, (label) => label.includes('резюме'), ['file']) ||
    (fields.UF_CRM_1782883151542?.type === 'file' ? 'UF_CRM_1782883151542' : '');
  if (!resumeField) throw new Error('RESUME_FILE_FIELD_NOT_FOUND');

  return {
    typeId: candidate.STATUS_ID,
    resumeField,
    resumeMultiple: fields[resumeField]?.isMultiple === true || fields[resumeField]?.isMultiple === 'Y',
    cityField,
    cityFieldType,
    cityOptions,
    educationField: findCustomField(fields, (label) => label.includes('образован')),
    companyField: findCustomField(
      fields,
      (label) => label === 'компания' || label.includes('место работы') || label.includes('работодатель'),
      ['string', 'text']
    )
  };
}

async function findDuplicate(phone, email, request = bitrix) {
  const checks = [];
  if (phone) checks.push(['PHONE', phone]);
  if (email) checks.push(['EMAIL', email]);

  for (const [type, value] of checks) {
    try {
      const result = await request('crm.duplicate.findbycomm', {
        entity_type: 'CONTACT',
        type,
        values: [value]
      });
      const ids = result.CONTACT || result.contact || [];
      if (ids.length) return Number(ids[0]);
    } catch (error) {
      if (!String(error.message).includes('METHOD_NOT_FOUND')) throw error;
    }
  }

  return 0;
}

function multifields(data) {
  const fm = {};
  let index = 0;
  if (data.phone) fm[`n${index++}`] = { typeId: 'PHONE', valueType: 'MOBILE', value: data.phone };
  if (data.email) fm[`n${index++}`] = { typeId: 'EMAIL', valueType: 'WORK', value: data.email };
  return fm;
}

async function addResumeTimelineComment(contactId, filename, buffer, source) {
  try {
    await bitrix('crm.timeline.comment.add', {
      fields: {
        ENTITY_ID: Number(contactId),
        ENTITY_TYPE_ID: 3,
        COMMENT: `Резюме прикреплено. Источник: ${source}.`,
        FILES: [[filename, buffer.toString('base64')]]
      }
    });
  } catch {
    const error = new Error(`BITRIX_COMMENT_ERROR: ${contactId}`);
    error.contactId = Number(contactId);
    throw error;
  }
}

function resumeValue(config, filename, buffer) {
  const file = [filename, buffer.toString('base64')];
  return config.resumeMultiple ? [file] : file;
}

function mappedCity(config, city) {
  if (!config.cityField || !city) return '';
  const key = normalized(city).replace(/^г\.?\s*/, '');
  if (['enumeration', 'list'].includes(config.cityFieldType)) {
    return config.cityOptions[key] || '';
  }
  return city;
}

async function verifyResumeFields(request, id, config, expected) {
  const result = await request('crm.item.get', { entityTypeId: 3, id, useOriginalUfNames: 'Y' });
  const item = result.item || {};
  const value = item[config.resumeField];
  const hasFile = (Array.isArray(value) ? value : [value]).some((file) =>
    Number(typeof file === 'object' && file !== null ? file.id : file) > 0
  );
  const matchesPosition = !expected.post || normalized(item.post) === normalized(expected.post);
  const matchesCity = !expected.city || String(item[config.cityField] || '') === String(expected.city);
  if (!hasFile || !matchesPosition || !matchesCity) {
    const error = new Error('RESUME_FIELDS_NOT_CONFIRMED');
    error.contactId = id;
    throw error;
  }
}

async function notifyResumeReceived(request, contactId, data, source) {
  try {
    const webhook = getResumeBitrixWebhook();
    const owner = Number(webhook.match(/\/rest\/(\d+)\//)?.[1] || 0);
    const configured = String(process.env.BITRIX_NOTIFY_USER_ID || '').trim();
    const recipient = configured ? Number(configured) : owner;
    if (!Number.isSafeInteger(recipient) || recipient < 1) throw new Error('INVALID_RECIPIENT');
    const plain = (value) => clean(value, 120).replace(/[\[\]]/g, '');
    const name = [data.last_name, data.first_name, data.middle_name].map(plain).filter(Boolean).join(' ') || 'Кандидат';
    const details = [
      '[B]Новое резюме в базе ИМЕНА[/B]',
      'Кандидат — ' + name,
      data.position ? 'Должность — ' + plain(data.position) : '',
      data.city ? 'Город — ' + plain(data.city) : '',
      'Источник — ' + plain(source),
      '[URL=https://imena1.bitrix24.kz/crm/contact/details/' + Number(contactId) + '/]Открыть карточку кандидата[/URL]'
    ].filter(Boolean).join('\n');
    const sent = await request('im.notify.system.add', { USER_ID: recipient, MESSAGE: details });
    if (!sent) throw new Error('NOTIFICATION_NOT_SENT');
    return true;
  } catch {
    console.warn('resume notification failed', { contactId: Number(contactId) });
    return false;
  }
}

async function saveCandidate(data, filename, buffer, source = 'сайт Imena.kz') {
  const config = await getContactConfiguration();
  let duplicateId = await findDuplicate(data.phone, data.email);
  let current = null;

  if (duplicateId) {
    current = await bitrix('crm.item.get', {
      entityTypeId: 3,
      id: duplicateId,
      useOriginalUfNames: 'Y'
    });

    // Не превращаем контакт клиента в кандидата при совпадении телефона или e-mail.
    if (String(current.item?.typeId || '') !== String(config.typeId)) {
      duplicateId = 0;
      current = null;
    }
  }

  const fields = {
    name: data.first_name || 'Кандидат',
    lastName: data.last_name,
    secondName: data.middle_name,
    post: data.position,
    typeId: config.typeId,
    opened: 'N',
    assignedById: 1,
    sourceDescription: data.company
      ? `Резюме загружено через ${source}. Компания по резюме: ${data.company}`
      : `Резюме загружено через ${source}`,
    [config.resumeField]: resumeValue(config, filename, buffer)
  };

  if (config.companyField && data.company) fields[config.companyField] = data.company;
  const cityValue = mappedCity(config, data.city);
  if (cityValue) fields[config.cityField] = cityValue;
  else if (data.city) fields.sourceDescription += ' . Город из резюме: ' + data.city;
  if (config.educationField && data.education) fields[config.educationField] = data.education;

  if (!duplicateId) {
    fields.fm = multifields(data);
    const created = await bitrix('crm.item.add', {
      entityTypeId: 3,
      useOriginalUfNames: 'Y',
      fields
    });
    const createdId = Number(created.item?.id);
    if (!createdId) throw new Error('CONTACT_CREATE_FAILED');
    await verifyCandidateType(createdId, config.typeId);
    await verifyResumeFields(bitrix, createdId, config, { post: data.position, city: fields[config.cityField] });
    await notifyResumeReceived(bitrix, createdId, data, source);
    await addResumeTimelineComment(createdId, filename, buffer, source);
    return { id: createdId, action: 'created' };
  }

  if (normalized(current.item?.sourceDescription).includes('резюме загружено через сайт imena.kz')) {
    fields.companyId = 0;
  }
  const existing = Object.values(current.item?.fm || {});
  const additions = multifields({
    phone: data.phone && !existing.some((row) => row.typeId === 'PHONE' && normalized(row.value) === normalized(data.phone)) ? data.phone : '',
    email: data.email && !existing.some((row) => row.typeId === 'EMAIL' && normalized(row.value) === normalized(data.email)) ? data.email : ''
  });
  if (Object.keys(additions).length) fields.fm = additions;

  await bitrix('crm.item.update', {
    entityTypeId: 3,
    id: duplicateId,
    useOriginalUfNames: 'Y',
    fields
  });
  await verifyCandidateType(duplicateId, config.typeId);
  await verifyResumeFields(bitrix, duplicateId, config, { post: data.position, city: fields[config.cityField] });
  await notifyResumeReceived(bitrix, duplicateId, data, source);
  await addResumeTimelineComment(duplicateId, filename, buffer, source);
  return { id: duplicateId, action: 'updated' };
}

async function verifyCandidateType(contactId, expectedTypeId, request = bitrix) {
  const result = await request('crm.item.get', {
    entityTypeId: 3,
    id: contactId,
    useOriginalUfNames: 'Y'
  });
  if (String(result.item?.typeId || '') !== String(expectedTypeId)) {
    throw new Error('CANDIDATE_TYPE_NOT_APPLIED');
  }
}

function timelineHasFile(comment) {
  return Object.values(comment?.FILES || {}).some((file) => Number(file?.id) > 0);
}

async function ensureTelegramAttachment(request, contactId, filename, buffer, fingerprint, source) {
  const marker = 'Telegram ID файла: ' + fingerprint;
  const filter = { ENTITY_ID: contactId, ENTITY_TYPE: 'contact' };
  try {
    for (let start = 0; ; start += 50) {
      const comments = await request('crm.timeline.comment.list', {
        filter, select: ['ID', 'COMMENT'], order: { ID: 'DESC' }, start
      });
      if (!Array.isArray(comments)) throw new Error('CONTACT_TIMELINE_UNAVAILABLE');
      if (comments.some((comment) => String(comment.COMMENT || '').endsWith(marker) && timelineHasFile(comment))) return;
      if (comments.length < 50) break;
    }

    const commentId = Number(await request('crm.timeline.comment.add', {
      fields: {
        ...filter,
        COMMENT: 'Резюме прикреплено. Источник: ' + source + '\n' + marker,
        FILES: [[filename, buffer.toString('base64')]]
      }
    }));
    if (!commentId) throw new Error('CONTACT_TIMELINE_UNAVAILABLE');
    if (!timelineHasFile(await request('crm.timeline.comment.get', { id: commentId }))) {
      throw new Error('CONTACT_FILE_NOT_CONFIRMED');
    }
  } catch {
    const error = new Error('BITRIX_COMMENT_ERROR');
    error.contactId = contactId;
    throw error;
  }
}

async function saveTelegramCandidate(request, data, filename, buffer, source) {
  const fingerprint = createHash('sha256').update(buffer).digest('hex');
  const origin = { originatorId: TELEGRAM_ORIGIN, originId: fingerprint };
  const config = await getContactConfiguration(request, false);
  const result = await request('crm.item.list', {
    entityTypeId: 3,
    filter: { '=originatorId': origin.originatorId, '=originId': origin.originId },
    select: ['id', 'typeId']
  });
  const previous = result.items?.find((item) => String(item.typeId) === String(config.typeId));
  const duplicateId = Number(previous?.id) || await findDuplicate(data.phone, data.email, request);
  const matched = duplicateId
    ? (await request('crm.item.get', { entityTypeId: 3, id: duplicateId, useOriginalUfNames: 'Y' })).item
    : null;
  const current = String(matched?.typeId || '') === String(config.typeId) ? matched : null;
  const candidateId = current ? Number(current.id) : 0;

  const missingFields = Object.keys(TELEGRAM_FIELDS).filter((name) => !data[name]);
  const fields = Object.fromEntries(Object.entries({
    name: data.first_name,
    lastName: data.last_name,
    secondName: data.middle_name,
    post: data.position,
    [config.resumeField]: resumeValue(config, filename, buffer)
  }).filter(([, value]) => Boolean(value)));
  if (config.companyField && data.company) fields[config.companyField] = data.company;
  if (config.educationField && data.education) fields[config.educationField] = data.education;
  const cityValue = mappedCity(config, data.city);
  if (config.cityField && cityValue) fields[config.cityField] = cityValue;
  const unmappedCity = Boolean(data.city && (!config.cityField || !cityValue));

  const existing = Object.values(current?.fm || {});
  const additions = multifields({
    phone: existing.some((row) => row.typeId === 'PHONE' && normalized(row.value) === normalized(data.phone)) ? '' : data.phone,
    email: existing.some((row) => row.typeId === 'EMAIL' && normalized(row.value) === normalized(data.email)) ? '' : data.email
  });
  if (Object.keys(additions).length) fields.fm = additions;

  const notes = ['Резюме из Telegram.'];
  if (missingFields.length) notes.push('Проверить поля: ' + missingFields.map((key) => TELEGRAM_FIELDS[key]).join(', ') + '.');
  if (unmappedCity) notes.push('Город из резюме: ' + data.city + '.');
  const note = notes.join(' ');
  if (!current?.sourceDescription) fields.sourceDescription = note;
  let id = candidateId;

  if (id) {
    if (Object.keys(fields).length) {
      await request('crm.item.update', { entityTypeId: 3, id, useOriginalUfNames: 'Y', fields });
    }
  } else {
    const created = await request('crm.item.add', {
      entityTypeId: 3,
      useOriginalUfNames: 'Y',
      fields: {
        ...fields, ...origin,
        name: fields.name || 'Кандидат из Telegram',
        typeId: config.typeId,
        opened: 'N',
        sourceDescription: note
      }
    });
    id = Number(created.item?.id);
    if (!id) throw new Error('CONTACT_CREATE_FAILED');
    await verifyCandidateType(id, config.typeId, request);
  }

  await verifyResumeFields(request, id, config, { post: data.position, city: cityValue });
  await notifyResumeReceived(request, id, data, source);
  await ensureTelegramAttachment(request, id, filename, buffer, fingerprint, [source, note].join(' '));
  return { id, action: candidateId ? 'updated' : 'created', needsReview: Boolean(missingFields.length || unmappedCity) };
}

module.exports = async function handler(req, res) {
  if (req.method === 'GET') {
    const configured = Boolean(getResumeBitrixWebhook());
    return reply(res, configured ? 200 : 503, { ok: configured, portal: configured ? 'imena1.bitrix24.kz' : null });
  }
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return reply(res, 405, { ok: false, message: 'Метод не поддерживается.' });
  }

  const telegramPortalConfigured = process.env.TELEGRAM_BITRIX_WEBHOOK !== undefined;
  const telegramRoute = telegramPortalConfigured && isAuthenticatedTelegram(req);
  const webhook = getResumeBitrixWebhook();
  if (!webhook) {
    return reply(res, 503, { ok: false, message: 'Интеграция ещё настраивается.' });
  }

  let uploadedFile;
  try {
    const form = formidable({
      maxFileSize: MAX_FILE_SIZE,
      maxFiles: 1,
      allowEmptyFiles: false,
      filter: ({ originalFilename }) => (telegramRoute ? TELEGRAM_EXTENSIONS : ALLOWED_EXTENSIONS)
        .has(path.extname(originalFilename || '').toLowerCase())
    });
    const [fields, files] = await form.parse(req);
    if (clean(fields.website?.[0] || fields.website)) return reply(res, 200, { ok: true });
    if (clean(fields.consent?.[0] || fields.consent) !== 'yes') {
      return reply(res, 400, { ok: false, message: 'Необходимо согласие на обработку персональных данных.' });
    }

    uploadedFile = Array.isArray(files.resume) ? files.resume[0] : files.resume;
    if (!uploadedFile) return reply(res, 400, { ok: false, message: 'Прикрепите резюме в формате PDF или DOCX.' });

    const fieldValue = (name) => clean(fields[name]?.[0] || fields[name]);
    const telegramImport = fieldValue('telegram_import') === 'yes';
    if (telegramPortalConfigured && telegramImport && !telegramRoute) {
      return reply(res, 401, { ok: false, message: 'Не удалось подтвердить отправителя Telegram.' });
    }
    let buffer;
    let text = '';

    try {
      ({ buffer, text } = await extractText(uploadedFile));
    } catch (error) {
      if (!telegramImport && !telegramRoute) throw error;
      buffer = await fs.readFile(uploadedFile.filepath);
      console.warn('telegram resume text extraction failed', {
        extension: path.extname(uploadedFile.originalFilename || '').toLowerCase(),
        errorType: String(error?.name || 'Error')
      });
    }

    const manualTelegramFields = ['first_name', 'last_name', 'position', 'city', 'phone'];
    const hasManualTelegramFields = manualTelegramFields.every((name) => Boolean(fieldValue(name)));
    if (clean(text).length < 80) {
      console.warn('resume text extraction too short', {
        extension: path.extname(uploadedFile.originalFilename || '').toLowerCase(),
        textLength: clean(text).length,
        telegramImport
      });
      if (!telegramRoute && (!telegramImport || !hasManualTelegramFields)) {
        const message = telegramImport
          ? 'Не удалось прочитать текст резюме. Повторите отправку с подписью: Имя; Фамилия; Должность; Город; Телефон.'
          : 'Не удалось прочитать текст резюме. Загрузите PDF с текстом или файл DOCX.';
        return reply(res, 422, { ok: false, message });
      }
    }

    const parsed = localResumeParse(text);
    const submitted = {
      first_name: fieldValue('first_name'),
      last_name: fieldValue('last_name'),
      position: fieldValue('position'),
      city: fieldValue('city'),
      phone: fieldValue('phone'),
      email: fieldValue('email')
    };
    const submittedValues = Object.fromEntries(
      Object.entries(submitted).filter(([, value]) => Boolean(value))
    );
    const data = Object.fromEntries(
      Object.entries({ ...parsed, ...submittedValues }).map(([key, value]) => [key, clean(value)])
    );
    const requiredFields = ['first_name', 'last_name', 'position', 'city'];
    const missingFields = requiredFields.filter((name) => !data[name]);
    const importMode = fieldValue('import_mode') === 'yes';
    const dryRun = fieldValue('dry_run') === 'yes';

    if (dryRun) {
      return reply(res, 200, {
        ok: true,
        preview: true,
        data,
        missingFields,
        detectedFields: Object.keys(data).filter((key) => Boolean(data[key]))
      });
    }

    if (telegramRoute) {
      const request = (method, params) => callBitrix(webhook, method, params);
      const source = fieldValue('source') || 'Telegram';
      const result = await saveTelegramCandidate(request, data, uploadedFile.originalFilename, buffer, source);
      return reply(res, 200, {
        ok: true,
        contactId: result.id,
        action: result.action,
        detectedFields: Object.keys(data).filter((key) => Boolean(data[key])),
        needsReview: result.needsReview
      });
    }

    if (telegramImport) {
      const requiredForTelegram = ['first_name', 'last_name', 'position', 'city', 'phone'];
      const missingForTelegram = requiredForTelegram.filter((name) => !data[name]);
      if (missingForTelegram.length) {
        console.warn('telegram resume required fields missing', { missingFields: missingForTelegram });
        const labels = {
          first_name: 'имя',
          last_name: 'фамилию',
          position: 'должность',
          city: 'город',
          phone: 'телефон'
        };
        return reply(res, 422, {
          ok: false,
          message: `Не распознаны обязательные поля: ${missingForTelegram.map((name) => labels[name]).join(', ')}. Добавьте их в подпись к резюме через точку с запятой: Имя; Фамилия; Должность; Город; Телефон.`
        });
      }
    }
    if (!importMode && missingFields.length) {
      const labels = { first_name: 'имя', last_name: 'фамилия', position: 'должность', city: 'город' };
      return reply(res, 422, {
        ok: false,
        message: `Уточните поля, которые не удалось распознать: ${missingFields.map((name) => labels[name]).join(', ')}.`,
        missingFields
      });
    }
    if (importMode && (!data.first_name || !data.last_name)) {
      return reply(res, 422, {
        ok: false,
        message: 'Не удалось определить имя и фамилию кандидата.',
        missingFields
      });
    }
    if (!data.phone && !data.email) {
      return reply(res, 422, {
        ok: false,
        message: 'В резюме не найден телефон или e-mail. Укажите один из контактов.',
        missingFields: ['phone', 'email']
      });
    }

    const campaign = ['utm_source', 'utm_medium', 'utm_campaign']
      .map((key) => fieldValue(key).slice(0, 100))
      .filter(Boolean)
      .join(' / ');
    const source = fieldValue('source') || (campaign ? `сайт Imena.kz / ${campaign}` : 'сайт Imena.kz');
    const result = await saveCandidate(data, uploadedFile.originalFilename || 'resume.pdf', buffer, source);
    console.log('resume upload succeeded', { contactId: result.id, action: result.action });
    return reply(res, 200, {
      ok: true,
      message: `Резюме загружено. Карточка кандидата №${result.id}.`,
      contactId: result.id,
      action: result.action,
      detectedFields: Object.keys(data).filter((key) => Boolean(data[key]))
    });
  } catch (error) {
    if (telegramRoute) console.error('Telegram CRM write failed', { kind: error.name, contactId: error.contactId || null });
    else console.error('resume upload failed', String(error.message || error));
    const errorText = String(error.message || error);
    const commentFailure = errorText.includes('BITRIX_COMMENT_ERROR');
    const userMessage = errorText.includes('RESUME_FIELDS_NOT_CONFIRMED')
      ? `Карточка №${error.contactId || ''} сохранена, но поле «Резюме», город или должность не подтверждены в Битрикс24. Проверьте карточку перед повторной загрузкой.`
      : errorText.includes('RESUME_FILE_FIELD_NOT_FOUND')
        ? 'В Битрикс24 не найдено файловое поле «Резюме». Проверьте настройки карточки контакта.'
        : commentFailure
      ? `Карточка кандидата №${error.contactId || ''} сохранена, но Bitrix не прикрепил резюме к комментарию. Отправьте файл повторно, чтобы добавить вложение.`
      : errorText.includes('maxFileSize')
        ? 'Файл слишком большой. Максимальный размер — 4 МБ.'
        : errorText.includes('CANDIDATE_TYPE_NOT_FOUND')
          ? 'В Bitrix24 не найден тип контакта «Кандидат».'
          : errorText.includes('CANDIDATE_TYPE_NOT_APPLIED')
            ? 'Bitrix24 не сохранил тип контакта «Кандидат». Резюме не подтверждено.'
            : errorText.includes('BITRIX_ERROR')
              ? 'Bitrix24 временно не принял резюме. Попробуйте ещё раз.'
              : 'Не удалось обработать резюме. Попробуйте ещё раз или свяжитесь с нами.';
    return reply(res, 500, { ok: false, message: userMessage, contactId: error.contactId || null });
  } finally {
    if (uploadedFile?.filepath) fs.unlink(uploadedFile.filepath).catch(() => {});
  }
};
