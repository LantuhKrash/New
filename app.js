'use strict';
(() => {
  const $ = sel => document.querySelector(sel);
  const $$ = sel => [...document.querySelectorAll(sel)];
  const services = window.SERVICES;
  const labels = {people:'Частным лицам', biz:'Бизнесу'};
  const contacts = window.SITE_CONTACTS || {};

  const menu = $('#navigation'), toggle = $('#menuToggle');
  function setMenu(open) {
    menu.classList.toggle('visible', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
  }
  toggle.addEventListener('click', () => setMenu(!menu.classList.contains('visible')));
  document.addEventListener('click', e => {
    if (!toggle.contains(e.target)) setMenu(false);
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && menu.classList.contains('visible')) {
      setMenu(false);
      toggle.focus();
    }
  });
  document.addEventListener('focusin', e => {
    if (!e.target.closest('.header')) setMenu(false);
  });
  toggle.addEventListener('keydown', e => {
    if (e.key === 'Tab' && !e.shiftKey && menu.classList.contains('visible')) {
      e.preventDefault();
      menu.querySelector('a').focus();
    }
  });
  menu.lastElementChild.addEventListener('keydown', e => {
    if (e.key === 'Tab' && !e.shiftKey && menu.classList.contains('visible')) {
      e.preventDefault();
      setMenu(false);
      $('.intro a').focus();
    }
  });
  matchMedia('(max-width:980px)').addEventListener('change', () => setMenu(false));

  const links = $$('nav a');
  function updateNav() {
    const current = links.filter(a => $(a.hash).getBoundingClientRect().top <= $('.header').offsetHeight + 80).pop();
    links.forEach(a => {
      if (current === a) a.setAttribute('aria-current','location');
      else a.removeAttribute('aria-current');
    });
  }
  document.addEventListener('scroll', updateNav, {passive:true});
  updateNav();

  function openDialog(dialog) {
    dialog.showModal();
    dialog.scrollTop = 0;
  }
  $$('dialog').forEach(dialog => {
    dialog.querySelector('.close').addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', e => {
      if (e.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) dialog.close();
    });
  });
  $$('[data-open]').forEach(button => button.addEventListener('click', () => openDialog(document.getElementById(button.dataset.open))));
  for (const link of $$('[data-chat]')) {
    const url = contacts[link.dataset.chat] || (link.dataset.chat === 'max' && contacts.maxWeb);
    if (url && url.startsWith('https://')) link.href = url;
    else link.hidden = true;
  }
  $('#maxHint').hidden = Boolean(contacts.max) || !contacts.maxWeb;
  $('#mapToggle').addEventListener('click', e => {
    const slot = $('#officeMap');
    slot.hidden = !slot.hidden;
    e.currentTarget.setAttribute('aria-expanded', String(!slot.hidden));
    e.currentTarget.textContent = slot.hidden ? 'Показать карту' : 'Скрыть карту';
    if (slot.hidden || slot.firstChild) return;
    const map = document.createElement('iframe');
    map.title = 'Яндекс Карты — Ростов-на-Дону, ул. Мильчакова, 10';
    map.referrerPolicy = 'no-referrer';
    map.allowFullscreen = true;
    map.src = 'https://yandex.ru/map-widget/v1/?ll=39.627652%2C47.218939&mode=search&text=' +
      encodeURIComponent('Ростов-на-Дону, улица Мильчакова, 10') + '&z=17';
    slot.append(map);
  });

  // All service icons use the same 48 × 48 canvas.
  const paths = {
    family:'M17 7c-5 0-7 3-7 8v3a7 7 0 0 0 14 0v-3c0-5-2-8-7-8ZM24 14c.5-5 2-8 7-8 5 0 7 4 7 9v2c0 3 2 6 3.5 8-2 1.4-5.3 2-8 2M4 42v-6c0-6 7-7 11-10m18 2c5 2 11 3 11 9v5M10 15c4 0 7-1 9-4 0 2 3 4 5 4M29 32a5 5 0 1 1-10 0 5 5 0 1 1 10 0Zm-14 11c0-4 4-6 9-6s9 2 9 6m-9-28c3 0 6-2 8-5 1 3 3 5 6 6',
    court:'M3 16 24 4l21 12v2H3Zm3 22h36M2 43h44M8 21h5m-4 0v14m3 0V21m5 0h5m-4 0v14m3 0V21m5 0h5m-4 0v14m3 0V21m5 0h5m-4 0v14m3 0V21M26 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z',
    house:'M3 22 24 5l21 17M8 20v22h32V20M4 42h40M19 42V28h10v14M33 12V6h6v11M27 18a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
    scroll:'M10 6h25c5 0 6 3 6 6v3h-7m0-4a5 5 0 0 1 4-5m-4 5v10M11 6C8 6 6 8 6 11v26c0 3 2 5 5 5h20c-5 0-6-4-6-7H6m7-21h13m-13 6h10m-10 6h6M40 22 29 33l-4 1 1-4 11-11a2 2 0 0 1 3 3Zm-5 0 3 3M31 42c2 0 3-2 3-5v-6',
    brief:'M5 13h38a2 2 0 0 1 2 2v23a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V15a2 2 0 0 1 2-2Zm12 0V8c0-1 .9-2 2-2h10c1.1 0 2 1 2 2v5M3 19l17 7m8 0 17-7M20 24h8v6h-8Z',
    money:'M32 15a11 11 0 1 1-22 0 11 11 0 1 1 22 0ZM19 21V9h4a3.5 3.5 0 0 1 0 7h-6m0 3h7M3 29h7v13H3Zm7 2 5-2h9c4 0 6 5 2 6h-7m9-1 12-6c4.5-2 7 3 3 6L29 43H18l-8-3',
    shield:'M24 4c7 5 13 6 18 7 0 21-7 27-18 33C13 38 6 32 6 11c5-1 11-2 18-7Zm-9 19 6 6 12-13',
    land:'M19 13 6 7v32l13 5 11-7 12 4V10l-8-3M19 27v17m11-17v10M34 14c0 7-9 14-9 14s-9-7-9-14a9 9 0 1 1 18 0Zm-6 0a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
    car:'M5 34V23l5-4 5-10h18l5 10 5 4v11ZM8 34v5h6v-5m20 0v5h6v-5M10 19h28M11 26h6m14 0h6M3 16h6m30 0h6',
    office:'M4 43h40M8 43V7l22-3v39m0-28 10 3v25M14 13h3m5 0h3m-11 7h3m5 0h3m-11 7h3m5 0h3m-11 7h3m5 0h3',
    time:'M43 24a19 19 0 1 1-38 0 19 19 0 1 1 38 0ZM24 12v13l9 5'
  };
  const catalog = $('#catalog'), query = $('#query'), more = $('#more');
  const serviceDialog = $('#serviceInfo'), subject = $('#subject');
  let group = 'all', expanded = false, selected;
  const normal = text => text.toLowerCase().replaceAll('ё','е').trim();
  const initialCount = 6;
  function showService(service) {
    selected = service;
    $('#category').textContent = labels[service.group];
    $('#serviceName').textContent = service.name;
    $('#serviceBody').textContent = service.body;
    $('#serviceDocs').textContent = service.docs;
    $('#fee').textContent = 'Пример цены — от ' + service.price.toLocaleString('ru-RU') + ' ₽. Стоимость вашей задачи согласуем отдельно.';
    openDialog(serviceDialog);
  }
  function card(service) {
    const el = document.createElement('button');
    el.className = 'service';
    el.setAttribute('aria-haspopup','dialog');
    el.innerHTML = '<svg aria-hidden="true" class="service-icon" viewBox="0 0 48 48"><path d="' + paths[service.icon] + '"/></svg>' +
      '<span class="plus" aria-hidden="true"></span><span class="service-name"></span><span class="sample"></span>';
    el.querySelector('.service-name').textContent = service.name;
    el.querySelector('.sample').textContent = service.sample;
    el.addEventListener('click', () => showService(service));
    return el;
  }
  function render() {
    const words = normal(query.value).split(/\s+/);
    const list = services.filter(s => {
      if (group !== 'all' && s.group !== group) return false;
      const search = normal([s.name,s.sample,s.keywords].join(' '));
      return words.every(w => search.includes(w));
    });
    const visible = expanded ? list : list.slice(0,initialCount);
    catalog.replaceChildren(...visible.map(card));
    $('.empty').hidden = list.length > 0;
    $('#count').textContent = 'Показано ' + visible.length + ' из ' + list.length;
    more.hidden = list.length <= initialCount;
    more.setAttribute('aria-expanded', String(expanded));
    more.textContent = expanded ? 'Свернуть список' : 'Показать все услуги (' + list.length + ')';
    $$('[data-filter]').forEach(btn => btn.setAttribute('aria-pressed', String(btn.dataset.filter === group)));
  }
  function applyFilters() { expanded = false; render(); }
  for (const btn of $$('[data-filter]')) btn.addEventListener('click', () => {
    group = btn.dataset.filter;
    applyFilters();
  });
  function searchPanel(show) {
    $('#searchToggle').setAttribute('aria-expanded', String(show));
    $('#searchBox').hidden = !show;
    if (show) query.focus();
    else {
      query.value = '';
      applyFilters();
      $('#searchToggle').focus();
    }
  }
  $('#searchToggle').addEventListener('click', () => searchPanel($('#searchBox').hidden));
  $('#clear').addEventListener('click', () => searchPanel(false));
  query.addEventListener('input', applyFilters);
  query.addEventListener('keydown', e => {
    if (e.key === 'Escape') { e.preventDefault(); searchPanel(false); }
  });
  $('#resetFilter').addEventListener('click', () => {
    group = 'all';
    query.value = '';
    applyFilters();
    query.focus();
  });
  more.addEventListener('click', () => {
    expanded = !expanded;
    render();
    if (expanded) catalog.children[initialCount].focus({preventScroll:true});
    else {
      $('[data-filter][aria-pressed="true"]').focus({preventScroll:true});
      $('#services').scrollIntoView();
    }
  });
  render();
  for (const [value, label] of Object.entries(labels)) {
    const opt = document.createElement('optgroup');
    opt.label = label;
    for (const s of services.filter(s => s.group === value)) opt.append(new Option(s.name, s.name));
    subject.append(opt);
  }
  $('#choose').addEventListener('click', () => {
    subject.value = selected.name;
    serviceDialog.close();
    location.hash = 'appeal';
    $('#appeal').scrollIntoView();
    $('#person').focus({preventScroll:true});
  });

  // The form only builds local text. It has no network submission path.
  const form = $('#request'), person = $('#person'), phone = $('#phone'), question = $('#question');
  const draft = $('#draft'), draftText = $('#draftText'), copyStatus = $('#copyStatus');
  const sendButton = $('#sendRequest'), requestStatus = $('#requestStatus');
  const reviewButton = form.querySelector('[type=submit]');
  let sending = false;
  function errorFor(input) {
    const value = input.value.trim();
    if (input === person) {
      if (!value) return 'Укажите имя.';
      if (!/^[\p{L}\p{M}]+(?:[ '’‑-][\p{L}\p{M}]+)*$/u.test(value) || !/\p{L}/u.test(value))
        return 'Введите имя буквами, без цифр и лишних знаков.';
    }
    if (input === phone) {
      if (!value) return 'Укажите телефон.';
      const digits = value.replace(/\D/g,'');
      if (!/^\+?[\d ()-]+$/.test(value) || !/^[^()]*(\(\d{1,5}\)[^()]*)?$/.test(value) ||
          /^-|-$|--/.test(value) || digits.length < 7 || digits.length > 15 || /^(\d)\1+$/.test(digits))
        return 'Проверьте номер. Допустимо от 7 до 15 цифр.';
      if ((value.startsWith('+7') || (!value.startsWith('+') && /^[78]/.test(digits) && digits.length !== 10)) && digits.length !== 11)
        return 'Введите полный номер с кодом +7 и ещё 10 цифрами.';
      if (/^\+ *0/.test(value) || (!value.startsWith('+') && digits.length === 11 && !/^[78]/.test(digits)))
        return 'Проверьте код страны. Для международного номера начните с +.';
      if ((digits.length === 11 && /^[78]/.test(digits) || !value.startsWith('+') && digits.length === 10) && /^(\d)\1{9}$/.test(digits.slice(-10)))
        return 'Проверьте цифры номера телефона.';
      if (!value.startsWith('+') && ![10,11].includes(digits.length))
        return 'Укажите 10 или 11 цифр либо добавьте код страны с плюсом.';
    }
    if (input === question && value && !/[\p{L}\p{N}]/u.test(value))
      return 'Опишите вопрос словами или оставьте поле пустым.';
    return '';
  }
  function validate(input) {
    const error = errorFor(input);
    document.getElementById(input.id + 'Error').textContent = error;
    input.setAttribute('aria-invalid', String(Boolean(error)));
    return !error;
  }
  const fields = [person, phone, question];
  for (const input of fields) {
    input.addEventListener('blur', () => { if (input.value) validate(input); });
    input.addEventListener('input', () => {
      if (input.getAttribute('aria-invalid') === 'true') validate(input);
    });
  }
  question.addEventListener('input', () => $('#counter').textContent = question.value.length + ' / 1500');
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (sending) return;
    requestStatus.textContent = '';
    sendButton.disabled = false;
    const invalid = fields.filter(f => !validate(f));
    if (invalid.length) {
      invalid[0].focus();
      invalid[0].scrollIntoView({block:'center'});
      return;
    }
    draftText.textContent = [
      'Здравствуйте! Меня зовут ' + person.value.trim() + '.',
      subject.value ? 'Меня интересует услуга «' + subject.value + '».' : 'Помогите, пожалуйста, выбрать подходящую услугу.',
      question.value.trim(),
      'Телефон для связи — ' + phone.value.trim()
    ].filter(Boolean).join('\n\n');
    openDialog(draft);
  });
  reviewButton.disabled = false;
  sendButton.addEventListener('click', async () => {
    if (location.protocol === 'file:') {
      copyStatus.textContent = 'Для отправки откройте сайт через Start-site.bat.';
      return;
    }
    const payload = {
      person: person.value.trim(),
      phone: phone.value.trim(),
      subject: subject.value,
      question: question.value.trim()
    };
    sending = true;
    sendButton.disabled = reviewButton.disabled = true;
    copyStatus.textContent = 'Отправляем обращение…';
    try {
      const response = await fetch('/api/request', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify(payload)
      });
      const result = await response.json();
      if (!response.ok) {
        (draft.open ? copyStatus : requestStatus).textContent = result.message;
        sendButton.disabled = false;
        return;
      }
      // Preserve a new draft if the visitor edited the form during delivery.
      if (person.value.trim() === payload.person && phone.value.trim() === payload.phone &&
          question.value.trim() === payload.question && subject.value === payload.subject) {
        form.reset();
        $('#counter').textContent = '0 / 1500';
      }
      draft.close();
      requestStatus.textContent = result.message;
    } catch {
      (draft.open ? copyStatus : requestStatus).textContent =
        'Не удалось подтвердить отправку. Проверьте, запущен ли сервер.';
      sendButton.disabled = false;
    } finally {
      sending = false;
      reviewButton.disabled = false;
    }
  });
  $('#copy').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(draftText.textContent);
      copyStatus.textContent = 'Черновик скопирован.';
    } catch {
      const selection = window.getSelection(), range = document.createRange();
      range.selectNodeContents(draftText);
      selection.removeAllRanges();
      selection.addRange(range);
      copyStatus.textContent = 'Текст выделен. Выберите «Копировать» на устройстве или скачайте файл.';
    }
  });
  $('#download').addEventListener('click', () => {
    const a = document.createElement('a');
    const blob = new Blob(['\uFEFF',draftText.textContent], {type:'text/plain;charset=utf-8'});
    const url = URL.createObjectURL(blob);
    a.href = url;
    a.download = 'Обращение.txt';
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  });
  $('#edit').addEventListener('click', () => { draft.close(); person.focus(); });
  $('#erase').addEventListener('click', () => {
    $('#confirmErase').hidden = false;
    $('#cancelErase').focus();
  });
  $('#cancelErase').addEventListener('click', () => {
    $('#confirmErase').hidden = true;
    $('#erase').focus();
  });
  $('#yesErase').addEventListener('click', () => {
    form.reset();
    fields.forEach(input => {
      input.removeAttribute('aria-invalid');
      document.getElementById(input.id + 'Error').textContent = '';
    });
    $('#counter').textContent = '0 / 1500';
    draft.close();
    person.focus();
  });
  draft.addEventListener('close', () => {
    draftText.textContent = '';
    copyStatus.textContent = '';
    $('#confirmErase').hidden = true;
  });
})();
