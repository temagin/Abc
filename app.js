(function () {
  'use strict';

  function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  const DEFAULT_CASE = {
    meta: { id: `CASE-${Date.now()}`, title: 'Нов казус', createdAt: new Date().toISOString() },
    road: { origin: '', baseline: '', direction: 'напред', laneCount: 2, width: 7, slopeLong: 0, slopeCross: 0, curveRadius: 0 },
    objects: [],
    traces: [],
    participants: [],
    deformations: [],
    visibility: { period: 'ден', weather: 'сухо', lighting: 'дневна', glare: 'няма' },
    calculations: {},
    chronology: [],
    assumptions: [],
    formulaAudit: [],
    notes: ''
  };

  const state = {
    currentModule: 'Начало',
    caseData: deepClone(DEFAULT_CASE),
    settings: {
      fontSize: 18,
      fontWeight: 600,
      contrast: 'normal',
      theme: 'light',
      alpha: 1,
      buttonScale: 1,
      radius: 10,
      aiStatus: 'изключен'
    },
    warnings: []
  };

  const modules = [
    'Начало', 'Бърз старт', 'Шаблони', 'Оглед', 'Начална точка', 'Следи', 'Участници',
    'Деформации', 'Видимост', 'Изчисления', 'Хронология', 'Чертеж', 'Справочници',
    'Формули и източници', 'Проверка на формули', 'Отчет', 'Настройки', 'AI режим'
  ];

  const topButtons = [
    { label: 'Нов казус', fn: resetCase },
    { label: 'Запази', fn: saveCase },
    { label: 'Зареди', fn: loadCase },
    { label: 'Добави участник', fn: () => quickAdd('participant') },
    { label: 'Добави обект', fn: () => quickAdd('object') },
    { label: 'Изчисли', fn: runCalculations },
    { label: 'Сравни сценарий', fn: compareScenario },
    { label: 'Печат', fn: () => window.print() },
    { label: 'Експорт', fn: exportCase },
    { label: 'AI', fn: () => setModule('AI режим') }
  ];

  function init() {
    try {
      renderTopActions();
      renderMenu();
      applySettings();
      renderModule();
      renderRightPanel();
    } catch (err) {
      const root = document.getElementById('moduleContent');
      if (root) {
        root.innerHTML = '<div class=\"card\"><h3>Грешка при стартиране</h3><p>Приложението не можа да се инициализира. Отворете файла в Chrome/Edge/Safari или стартирайте през локален сървър.</p><pre style=\"white-space:pre-wrap\"></pre></div>';
        const pre = root.querySelector('pre');
        if (pre) pre.textContent = String(err && err.message ? err.message : err);
      }
    }
  }

  function el(tag, props = {}, children = []) {
    const node = document.createElement(tag);
    Object.entries(props).forEach(([k, v]) => {
      if (k === 'className') node.className = v;
      else if (k.startsWith('on') && typeof v === 'function') node.addEventListener(k.slice(2).toLowerCase(), v);
      else node[k] = v;
    });
    [].concat(children).forEach(c => {
      if (typeof c === 'string') node.appendChild(document.createTextNode(c));
      else if (c) node.appendChild(c);
    });
    return node;
  }

  function renderTopActions() {
    const root = document.getElementById('topActions');
    root.innerHTML = '';
    topButtons.forEach(({ label, fn }) => {
      const b = el('button', { textContent: label, onclick: fn });
      b.style.width = 'auto';
      root.appendChild(b);
    });
  }

  function renderMenu() {
    const root = document.getElementById('leftPanel');
    root.innerHTML = '';
    modules.forEach(m => {
      root.appendChild(el('button', {
        className: `menu-button ${state.currentModule === m ? 'active' : ''}`,
        textContent: m,
        onclick: () => setModule(m)
      }));
    });
  }

  function setModule(name) {
    state.currentModule = name;
    renderMenu();
    renderModule();
  }

  function renderModule() {
    const title = document.getElementById('moduleTitle');
    const subtitle = document.getElementById('moduleSubtitle');
    const root = document.getElementById('moduleContent');

    title.textContent = state.currentModule;
    root.innerHTML = '';

    const handlers = {
      'Начало': renderHome,
      'Бърз старт': renderQuickStart,
      'Шаблони': renderTemplates,
      'Оглед': renderObjects,
      'Начална точка': renderRoad,
      'Следи': renderTraces,
      'Участници': renderParticipants,
      'Деформации': renderDeformations,
      'Видимост': renderVisibility,
      'Изчисления': renderCalculations,
      'Хронология': renderChronology,
      'Чертеж': renderDrawing,
      'Справочници': renderReferences,
      'Формули и източници': renderFormulaCatalog,
      'Проверка на формули': renderFormulaAudit,
      'Отчет': renderReport,
      'Настройки': renderSettings,
      'AI режим': renderAI
    };

    const fn = handlers[state.currentModule] || renderHome;
    subtitle.textContent = moduleSubtitle(state.currentModule);
    root.appendChild(fn());
    renderRightPanel();
  }

  function moduleSubtitle(moduleName) {
    const map = {
      'Начало': 'Работа по ред: Оглед → Координатна система → Обекти → Следи → Изчисления → Извод.',
      'Проверка на формули': 'Оригинална формула, коригирана формула и основание за промяна.',
      'AI режим': 'AI е допълнение. Изчисленията остават проследими и независими от интернет.'
    };
    return map[moduleName] || 'Професионален модул за съдебно-техническа работа.';
  }

  function renderHome() {
    const wrap = el('div');
    wrap.append(
      card('Казус', `<b>${state.caseData.meta.title}</b><br>ID: ${state.caseData.meta.id}<br>Създаден: ${new Date(state.caseData.meta.createdAt).toLocaleString('bg-BG')}`),
      card('Ред на работа', '1) Проверка на формули от Excel.<br>2) Архитектура и данни.<br>3) Въвеждане на оглед.<br>4) Изчисления и чувствителност.<br>5) Технически извод.'),
      card('Важно', 'При липса на данни системата маркира „изисква експертна верификация“. Не се генерират категорични изводи от несигурни стойности.')
    );
    return wrap;
  }

  function renderQuickStart() {
    const c = el('div');
    c.appendChild(card('Бърз старт', '1. Избери шаблон.<br>2. Добави участници и следи.<br>3. Стартирай изчисления.<br>4. Прегледай отчет.'));
    return c;
  }

  function renderTemplates() {
    const templates = [
      'леко чукване между две коли', 'удар отзад', 'челен удар', 'страничен удар вляво', 'страничен удар вдясно',
      'удар в кръстовище', 'удар при отнемане на предимство', 'удар в дърво', 'удар в стълб', 'удар в мантинела',
      'удар в спрял автомобил', 'удар при движение назад', 'автомобил и пешеходец', 'автомобил и велосипедист',
      'автомобил и тротинетка', 'автомобил и животно', 'верижно ПТП', 'заслепяване', 'ниска видимост', 'липса на реакция',
      'съмнение за внезапно неразположение'
    ];
    const wrap = el('div');
    const buttons = el('div', { className: 'inline-buttons' });
    templates.forEach(t => buttons.appendChild(el('button', {
      textContent: t,
      onclick: () => applyTemplate(t)
    })));
    wrap.append(cardNode('Шаблони', buttons));
    return wrap;
  }

  function applyTemplate(name) {
    state.caseData.meta.title = `Казус: ${name}`;
    state.caseData.participants = [];
    state.caseData.traces = [];
    state.caseData.objects = [];

    if (name.includes('пешеходец')) {
      state.caseData.participants.push({ id: 1, type: 'автомобил', speedBefore: 50, speedAfter: 20, reaction: 1.0 });
      state.caseData.participants.push({ id: 2, type: 'пешеходец', speedBefore: 5, speedAfter: 0, reaction: 0 });
    } else {
      state.caseData.participants.push({ id: 1, type: 'автомобил', speedBefore: 60, speedAfter: 25, reaction: 1.2 });
      state.caseData.participants.push({ id: 2, type: 'автомобил', speedBefore: 45, speedAfter: 10, reaction: 1.0 });
    }
    state.caseData.assumptions.push(`Шаблон зареден: ${name}`);
    alert('Шаблонът е зареден. Прегледайте и коригирайте входните данни.');
    renderModule();
  }

  function renderRoad() {
    const r = state.caseData.road;
    const wrap = el('div');
    const form = el('div', { className: 'card grid-2' });

    form.innerHTML = `
      <div><label>Начална точка</label><input id="road-origin" value="${r.origin}"></div>
      <div><label>Базова линия</label><input id="road-baseline" value="${r.baseline}"></div>
      <div><label>Посока</label><select id="road-direction"><option>напред</option><option>назад</option></select></div>
      <div><label>Брой ленти</label><input id="road-lanes" type="number" min="1" value="${r.laneCount}"></div>
      <div><label>Широчина (m)</label><input id="road-width" type="number" step="0.1" value="${r.width}"></div>
      <div><label>Надлъжен наклон (%)</label><input id="road-slope-long" type="number" step="0.1" value="${r.slopeLong}"></div>
      <div><label>Напречен наклон (%)</label><input id="road-slope-cross" type="number" step="0.1" value="${r.slopeCross}"></div>
      <div><label>Радиус на завой (m)</label><input id="road-radius" type="number" step="1" value="${r.curveRadius}"></div>
    `;

    const save = el('button', { className: 'primary', textContent: 'Запази начална точка', onclick: () => {
      r.origin = val('road-origin');
      r.baseline = val('road-baseline');
      r.direction = val('road-direction');
      r.laneCount = num('road-lanes');
      r.width = num('road-width');
      r.slopeLong = num('road-slope-long');
      r.slopeCross = num('road-slope-cross');
      r.curveRadius = num('road-radius');
      alert('Данните за координатната система са записани.');
      renderRightPanel();
    }});

    form.querySelector('#road-direction').value = r.direction;
    wrap.append(form, save);
    return wrap;
  }

  function renderObjects() {
    const wrap = el('div');
    const add = el('button', { className: 'primary', textContent: 'Добави обект от огледа', onclick: () => {
      state.caseData.objects.push({ id: state.caseData.objects.length + 1, type: 'ориентир', x: 0, y: 0, confidence: 0.7, source: 'оглед' });
      renderModule();
    }});
    wrap.appendChild(add);
    wrap.appendChild(arrayTable(state.caseData.objects, ['id', 'type', 'x', 'y', 'confidence', 'source'], 'Няма въведени обекти.'));
    return wrap;
  }

  function renderTraces() {
    const wrap = el('div');
    wrap.appendChild(el('button', { className: 'primary', textContent: 'Добави следа', onclick: () => {
      state.caseData.traces.push({ id: state.caseData.traces.length + 1, type: 'спирачна', length: 0, mu: 0.7, slope: 0, abs: 'да', participant: 'неустановено', confidence: 0.5 });
      renderModule();
    }}));
    wrap.appendChild(arrayTable(state.caseData.traces, ['id', 'type', 'length', 'mu', 'slope', 'abs', 'participant', 'confidence'], 'Няма въведени следи.'));
    return wrap;
  }

  function renderParticipants() {
    const wrap = el('div');
    wrap.appendChild(el('button', { className: 'primary', textContent: 'Добави участник', onclick: () => {
      if (state.caseData.participants.length >= 6) {
        alert('Достигнат е текущият лимит от 6 участника.');
        return;
      }
      state.caseData.participants.push({ id: state.caseData.participants.length + 1, type: 'автомобил', mass: 1500, speedBefore: 50, speedAfter: 0, reaction: 1.0, abs: 'да', esp: 'да' });
      renderModule();
    }}));
    wrap.appendChild(arrayTable(state.caseData.participants, ['id', 'type', 'mass', 'speedBefore', 'speedAfter', 'reaction', 'abs', 'esp'], 'Няма въведени участници.'));
    return wrap;
  }

  function renderDeformations() {
    const wrap = el('div');
    wrap.append(
      card('Предупреждение', 'Не могат да се правят категорични изводи само по деформации без допълнителни данни.'),
      el('button', { className: 'primary', textContent: 'Добави деформация', onclick: () => {
        state.caseData.deformations.push({ participantId: 1, zone: 'отпред', width: 0.6, dMin: 0.05, dMax: 0.2, dAvg: 0.12, overlap: 30 });
        renderModule();
      }}),
      arrayTable(state.caseData.deformations, ['participantId', 'zone', 'width', 'dMin', 'dMax', 'dAvg', 'overlap'], 'Няма въведени деформации.')
    );
    return wrap;
  }

  function renderVisibility() {
    const v = state.caseData.visibility;
    const wrap = el('div');
    const box = el('div', { className: 'card grid-2' });
    box.innerHTML = `
      <div><label>Период</label><select id="vis-period"><option>ден</option><option>здрач</option><option>нощ</option></select></div>
      <div><label>Настилка / време</label><select id="vis-weather"><option>сухо</option><option>мокро</option><option>дъжд</option><option>мъгла</option><option>сняг</option></select></div>
      <div><label>Осветеност</label><select id="vis-light"><option>дневна</option><option>улично осветление</option><option>къси светлини</option><option>дълги светлини</option></select></div>
      <div><label>Заслепяване</label><select id="vis-glare"><option>няма</option><option>слънце</option><option>фарове</option><option>отражение</option></select></div>
    `;
    const save = el('button', { className: 'primary', textContent: 'Запази видимост', onclick: () => {
      v.period = val('vis-period');
      v.weather = val('vis-weather');
      v.lighting = val('vis-light');
      v.glare = val('vis-glare');
      renderRightPanel();
    }});
    wrap.append(box, save);
    ['period', 'weather', 'lighting', 'glare'].forEach(k => { box.querySelector(`#vis-${k === 'lighting' ? 'light' : k}`).value = v[k]; });
    return wrap;
  }

  function renderCalculations() {
    const wrap = el('div');
    wrap.appendChild(card('Основни изчисления', 'Реакционен път, спирачен път, общ опасен път, скорост по следи, кинетична енергия, импулс, ΔV.'));
    wrap.appendChild(el('button', { className: 'primary', textContent: 'Стартирай изчисления', onclick: runCalculations }));

    if (Object.keys(state.caseData.calculations).length > 0) {
      wrap.appendChild(arrayTable([state.caseData.calculations], Object.keys(state.caseData.calculations), ''));
    }
    return wrap;
  }

  function runCalculations() {
    const p = state.caseData.participants[0];
    if (!p) {
      alert('Добавете поне един участник.');
      return;
    }

    const v0 = Math.max(0, Number(p.speedBefore) || 0) / 3.6;
    const tr = Math.max(0, Number(p.reaction) || 0);
    const mu = guessMu(state.caseData.visibility.weather);
    const g = 9.81;

    const reactionDistance = v0 * tr;
    const brakingDistance = mu > 0 ? (v0 * v0) / (2 * mu * g) : null;
    const totalStopping = brakingDistance === null ? null : reactionDistance + brakingDistance;
    const energy = 0.5 * (Number(p.mass) || 0) * v0 * v0;
    const momentum = (Number(p.mass) || 0) * v0;
    const deltaV = Math.max(0, ((Number(p.speedBefore) || 0) - (Number(p.speedAfter) || 0)) / 3.6);

    const sensitivity = {
      muMin: +(mu * 0.9).toFixed(3),
      muMax: +(mu * 1.1).toFixed(3),
      trMin: +(tr * 0.9).toFixed(3),
      trMax: +(tr * 1.1).toFixed(3)
    };

    state.caseData.calculations = {
      'скорост_преди_km_h': +(v0 * 3.6).toFixed(2),
      'реакционен_път_m': +reactionDistance.toFixed(2),
      'спирачен_път_m': brakingDistance === null ? 'изисква експертна верификация' : +brakingDistance.toFixed(2),
      'опасен_път_m': totalStopping === null ? 'изисква експертна верификация' : +totalStopping.toFixed(2),
      'кинетична_енергия_J': +energy.toFixed(2),
      'импулс_kgm_s': +momentum.toFixed(2),
      'deltaV_m_s': +deltaV.toFixed(2),
      'чувствителност': JSON.stringify(sensitivity)
    };

    recalcWarnings();
    renderModule();
  }

  function renderChronology() {
    const c = state.caseData.chronology;
    const wrap = el('div');
    wrap.appendChild(el('button', { className: 'primary', textContent: 'Добави събитие', onclick: () => {
      c.push({ t: c.length, event: 'възникване на опасността', participant: '1' });
      renderModule();
    }}));
    wrap.appendChild(arrayTable(c, ['t', 'event', 'participant'], 'Няма въведена хронология.'));
    return wrap;
  }

  function renderDrawing() {
    return cardNode('Чертеж', el('div', {}, [
      el('p', { textContent: 'Офлайн скица (MVP): модулът е подготвен за drag-and-drop библиотека в следваща версия.' }),
      el('p', { className: 'muted', textContent: 'Текущо: маркирайте позиции през „Оглед“ и „Следи“. Добавете конфликтна точка в Хронология.' })
    ]));
  }

  function renderReferences() {
    const refs = [
      ['Коефициенти на сцепление (ориентир)', 'Сух асфалт: 0.7–0.9; мокър: 0.4–0.6; сняг: 0.2–0.35'],
      ['Време за реакция (ориентир)', 'Нормално: ~1.0 s; забавено: 1.5–2.5 s'],
      ['Бележка', 'Прилагането на нормативни текстове изисква актуална правна проверка.']
    ];
    const table = el('table');
    table.innerHTML = '<tr><th>Справка</th><th>Съдържание</th></tr>' + refs.map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td></tr>`).join('');
    return cardNode('Справочници', table);
  }

  function renderFormulaCatalog() {
    const rows = [
      ['Реакционен път', 's_r = v · t_r', 'Класическа механика', 'm = (m/s)·s'],
      ['Спирачен път', 's_b = v² / (2·μ·g)', 'Класическа механика', 'v в m/s'],
      ['Кинетична енергия', 'E_k = 0.5·m·v²', 'Класическа механика', 'J'],
      ['Импулс', 'p = m·v', 'Класическа механика', 'kg·m/s']
    ];
    const table = el('table');
    table.innerHTML = '<tr><th>Наименование</th><th>Формула</th><th>Произход</th><th>Единици / бележки</th></tr>' + rows.map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td><td>${r[3]}</td></tr>`).join('');
    const note = el('p', { className: 'muted', textContent: 'При неясна приложимост: маркирайте „изисква експертна верификация“.' });
    return cardNode('Формули, методика и източници', el('div', {}, [table, note]));
  }

  function renderFormulaAudit() {
    const wrap = el('div');
    wrap.appendChild(card('Excel проверка', 'Качете файл и регистрирайте проверка на формули. Ако формула е неясна: „изисква експертна верификация“.'));

    const upload = el('input', { type: 'file', accept: '.xlsx,.xls,.csv' });
    upload.addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      state.caseData.assumptions.push(`Получен файл за проверка: ${file.name}`);
      alert('Файлът е регистриран. За пълна автоматична XLSX проверка е необходим парсер/модул в следващ етап.');
    });
    wrap.appendChild(upload);

    wrap.appendChild(el('button', { className: 'primary', textContent: 'Добави запис в проверката', onclick: () => {
      state.caseData.formulaAudit.push({
        module: 'пример',
        original: 'v = sqrt(2*μ*g*s)',
        corrected: 'v = sqrt(2*μ*g*s)',
        status: 'коректна',
        reason: 'Проверена по класическа механика'
      });
      renderModule();
    }}));

    wrap.appendChild(arrayTable(
      state.caseData.formulaAudit,
      ['module', 'original', 'corrected', 'status', 'reason'],
      'Няма записи. Добавете резултати от проверката на формулите.'
    ));

    return wrap;
  }

  function renderReport() {
    const calc = state.caseData.calculations;
    const text = [
      `Казус: ${state.caseData.meta.title}`,
      `Участници: ${state.caseData.participants.length}`,
      `Следи: ${state.caseData.traces.length}`,
      `Обекти: ${state.caseData.objects.length}`,
      `Основни резултати: ${JSON.stringify(calc)}`,
      `Предупреждения: ${state.warnings.join('; ') || 'няма'}`,
      'Технически извод: изведете само в рамките на наличните данни и достоверност.'
    ].join('\n');

    const area = el('textarea', { rows: 12, value: text });
    return cardNode('Отчет', area);
  }

  function renderSettings() {
    const s = state.settings;
    const box = el('div', { className: 'card grid-2' });
    box.innerHTML = `
      <div><label>Размер на шрифта</label><input id="set-font" type="range" min="16" max="26" value="${s.fontSize}"></div>
      <div><label>Дебелина на текст</label><input id="set-weight" type="range" min="500" max="800" step="100" value="${s.fontWeight}"></div>
      <div><label>Прозрачност на панели</label><input id="set-alpha" type="range" min="0.7" max="1" step="0.05" value="${s.alpha}"></div>
      <div><label>Размер бутони</label><input id="set-bscale" type="range" min="1" max="1.4" step="0.05" value="${s.buttonScale}"></div>
      <div><label>Заобляне на бутони</label><input id="set-radius" type="range" min="4" max="20" value="${s.radius}"></div>
      <div><label>Тема</label><select id="set-theme"><option value="light">светла</option><option value="dark">тъмна</option><option value="yellowblack">жълто-черна</option><option value="bluegray">синя/сива</option></select></div>
    `;

    const save = el('button', { className: 'primary', textContent: 'Приложи настройки', onclick: () => {
      s.fontSize = num('set-font');
      s.fontWeight = num('set-weight');
      s.alpha = num('set-alpha');
      s.buttonScale = num('set-bscale');
      s.radius = num('set-radius');
      s.theme = val('set-theme');
      applySettings();
    }});

    box.querySelector('#set-theme').value = s.theme;
    return el('div', {}, [box, save]);
  }

  function renderAI() {
    const box = el('div');
    const status = state.settings.aiStatus;
    box.append(
      card('AI режим', `Статус: <b>${status}</b><br>AI е допълнение. Системата работи напълно офлайн и без AI.`),
      card('Ограничения', 'AI не трябва да измисля факти, да заменя проверимите изчисления или да дава правни/медицински заключения без основание.')
    );
    box.appendChild(el('button', { className: 'primary', textContent: 'Превключи AI статус', onclick: () => {
      const order = ['изключен', 'включен', 'недостъпен'];
      const idx = order.indexOf(state.settings.aiStatus);
      state.settings.aiStatus = order[(idx + 1) % order.length];
      renderModule();
    }}));
    return box;
  }

  function renderRightPanel() {
    recalcWarnings();
    const root = document.getElementById('rightPanel');
    root.innerHTML = '';

    root.appendChild(cardNode('Междинни резултати', el('pre', { textContent: JSON.stringify(state.caseData.calculations, null, 2) || '{}' })));

    const t = document.getElementById('warningBoxTemplate').content.cloneNode(true);
    const ul = t.querySelector('ul');
    if (state.warnings.length === 0) ul.appendChild(el('li', { textContent: 'Няма активни предупреждения.' }));
    else state.warnings.forEach(w => ul.appendChild(el('li', { textContent: w })));
    root.appendChild(t);

    root.appendChild(card('Достоверност', `Обща оценка: <span class="badge ${state.warnings.length ? 'warn' : 'ok'}">${state.warnings.length ? 'средна' : 'добра'}</span>`));
    root.appendChild(card('Кратък технически извод', 'Изводите са валидни само в диапазона на входните данни и допусканията.'));
  }

  function recalcWarnings() {
    const warnings = [];
    if (state.caseData.participants.length === 0) warnings.push('Липсват участници.');
    if (!state.caseData.road.origin) warnings.push('Не е въведена начална точка.');
    if (state.caseData.formulaAudit.length === 0) warnings.push('Липсва отчет от проверка на формули.');
    if (state.caseData.visibility.weather === 'сняг') warnings.push('Повишена неопределеност при сняг: проверете μ и видимост.');
    state.warnings = warnings;
  }

  function guessMu(weather) {
    const map = { сухо: 0.75, мокро: 0.55, дъжд: 0.5, мъгла: 0.55, сняг: 0.25 };
    return map[weather] ?? 0.6;
  }

  function quickAdd(type) {
    if (type === 'participant') {
      setModule('Участници');
      return;
    }
    if (type === 'object') {
      setModule('Оглед');
    }
  }

  function compareScenario() {
    const calc = state.caseData.calculations;
    if (!calc.опасен_път_m || typeof calc.опасен_път_m !== 'number') {
      alert('Първо изпълнете изчисления.');
      return;
    }
    const min = +(calc.опасен_път_m * 0.9).toFixed(2);
    const max = +(calc.опасен_път_m * 1.1).toFixed(2);
    alert(`Сценарии (опасен път): min=${min} m; most likely=${calc.опасен_път_m} m; max=${max} m`);
  }

  function saveCase() {
    try {
      localStorage.setItem('ate_case', JSON.stringify(state.caseData));
      localStorage.setItem('ate_settings', JSON.stringify(state.settings));
      alert('Казусът е записан локално.');
    } catch (e) {
      alert('Локалното записване е недостъпно в този режим. Ползвайте „Експорт“.');
    }
  }

  function loadCase() {
    try {
      const c = JSON.parse(localStorage.getItem('ate_case') || 'null');
      const s = JSON.parse(localStorage.getItem('ate_settings') || 'null');
      if (c) state.caseData = c;
      if (s) state.settings = s;
      applySettings();
      renderModule();
      alert('Казусът е зареден.');
    } catch (e) {
      alert('Грешка при зареждане: ' + (e && e.message ? e.message : 'неизвестна'));
    }
  }

  function exportCase() {
    const blob = new Blob([JSON.stringify(state.caseData, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${state.caseData.meta.id}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  function resetCase() {
    state.caseData = deepClone(DEFAULT_CASE);
    renderModule();
  }

  function applySettings() {
    const s = state.settings;
    const root = document.documentElement;
    root.style.setProperty('--font-size', `${s.fontSize}px`);
    root.style.setProperty('--font-weight', `${s.fontWeight}`);
    root.style.setProperty('--panel-alpha', `${s.alpha}`);
    root.style.setProperty('--button-scale', `${s.buttonScale}`);
    root.style.setProperty('--radius', `${s.radius}px`);

    const themes = {
      light: { bg: '#f4f6f8', panel: '#ffffff', text: '#111827', border: '#d1d5db', accent: '#0f4c81' },
      dark: { bg: '#101418', panel: '#1a2027', text: '#f3f4f6', border: '#374151', accent: '#3b82f6' },
      yellowblack: { bg: '#0d0d0d', panel: '#1a1a1a', text: '#ffea00', border: '#444', accent: '#ffd600' },
      bluegray: { bg: '#e7edf3', panel: '#f8fbff', text: '#1f2937', border: '#b7c5d6', accent: '#355c7d' }
    };
    const t = themes[s.theme] || themes.light;
    Object.entries(t).forEach(([k, v]) => root.style.setProperty(`--${k}`, v));
  }

  function arrayTable(arr, keys, emptyText) {
    if (!arr || arr.length === 0) return card('Списък', emptyText || 'Няма данни.');
    const table = el('table');
    const head = `<tr>${keys.map(k => `<th>${k}</th>`).join('')}</tr>`;
    const rows = arr.map(item => `<tr>${keys.map(k => `<td>${item[k] ?? ''}</td>`).join('')}</tr>`).join('');
    table.innerHTML = head + rows;
    return table;
  }

  function card(title, html) {
    const node = el('div', { className: 'card' });
    node.innerHTML = `<h3>${title}</h3><div>${html}</div>`;
    return node;
  }

  function cardNode(title, child) {
    const node = el('div', { className: 'card' });
    node.appendChild(el('h3', { textContent: title }));
    node.appendChild(child);
    return node;
  }

  function val(id) {
    const n = document.getElementById(id);
    return n ? n.value : '';
  }

  function num(id) {
    const n = Number(val(id));
    return Number.isFinite(n) ? n : 0;
  }

  init();
})();
