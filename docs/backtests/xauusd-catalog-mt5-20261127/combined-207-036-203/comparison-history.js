'use strict';

(() => {
  const id = name => document.getElementById(name);
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const currency = new Intl.NumberFormat('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2});
  const monthLabel = new Intl.DateTimeFormat('ms-MY', {month: 'short', year: 'numeric', timeZone: 'UTC'});
  const formatMoney = amount => `US$${currency.format(amount)}`;

  function makePlayer(button, slider, final, interval, label, render) {
    let timer = null;
    const updateButton = () => {
      button.textContent = timer === null ? (reduced.matches ? 'Langkah seterusnya' : label) : 'Jeda';
    };
    function stop() {
      if (timer !== null) window.clearInterval(timer);
      timer = null;
      updateButton();
    }
    function seek(step) {
      slider.value = String(step);
      render(step);
    }
    slider.max = String(final);
    slider.addEventListener('input', () => { stop(); seek(Number(slider.value)); });
    button.addEventListener('click', () => {
      const current = Number(slider.value);
      if (timer !== null) { stop(); return; }
      if (reduced.matches) { seek(current === final ? 0 : current + 1); return; }
      if (current === final) seek(0);
      timer = window.setInterval(() => {
        const next = Number(slider.value) + 1;
        seek(next);
        if (next === final) stop();
      }, interval);
      updateButton();
    });
    reduced.addEventListener('change', stop);
    button.disabled = slider.disabled = false;
    seek(Math.min(final, Number(slider.value)));
    updateButton();
  }

  const example = [20, 40, 80, 100, 160, 250, 320, 640, 320, 250];
  makePlayer(id('cmp-lot-play'), id('cmp-lot-range'), example.length - 1, 700, 'Main tangga lot', step => {
    const cash = example[step];
    const targeted = cash < 100 ? .10 : cash < 250 ? .12 : .15;
    const doubling = .10 * 2 ** Math.floor(Math.log2(cash / 20));
    id('cmp-lot-capital').value = `US$${cash}`;
    id('cmp-lot-targeted').value = `${targeted.toFixed(2)} lot`;
    id('cmp-lot-doubling').value = `${doubling.toFixed(2)} lot`;
    id('cmp-lot-range').setAttribute('aria-valuetext', `Baki US$${cash}, lama 0.10 lot, baharu ${targeted.toFixed(2)} lot, gandaan ${doubling.toFixed(2)} lot`);
  });

  const data = window.XAUUSD_COMPARISON_DATA;
  const canvas = id('cmp-history-chart');
  const ctx = canvas.getContext('2d');
  if (!ctx || !data?.months?.length) return;
  const keys = ['old', 'targeted', 'doubling'];
  if (!keys.every(key => data.versions[key]?.balance?.length === data.months.length)) return;
  const dates = ['Baki mula', ...data.months.map(month => monthLabel.format(new Date(`${month}-01T00:00:00Z`)))];
  const root = getComputedStyle(document.documentElement);
  const color = name => root.getPropertyValue(name).trim();
  const series = keys.map((key, index) => ({
    key, values: [20, ...data.versions[key].balance], color: color(['--chart-two', '--green', '--chart-three'][index]),
    dash: [[], [7, 3], [2, 3]][index],
  }));
  const range = id('cmp-history-range');
  const focus = id('cmp-history-focus');
  const end = dates.length - 1;
  const grid = new Intl.NumberFormat('en-US', {maximumFractionDigits: 0});

  function draw() {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!width || !height) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 3);
    if (canvas.width !== Math.round(width * ratio) || canvas.height !== Math.round(height * ratio)) {
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
    }
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, width, height);
    const visible = focus.checked ? series.slice(0, 2) : series;
    const max = Math.max(...visible.flatMap(line => line.values));
    const unit = focus.checked ? 200 : 2500;
    const ceiling = Math.ceil(max / unit) * unit;
    ctx.font = `${width < 460 ? 10 : 11}px ${color('--number-font')}`;
    const firstX = Math.ceil(ctx.measureText(grid.format(ceiling)).width) + 12;
    const lastX = width - 10;
    const top = 20;
    const bottom = height - 24;
    const x = index => firstX + (lastX - firstX) * index / end;
    const y = value => bottom - (bottom - top) * value / ceiling;
    ctx.lineWidth = 1;
    ctx.fillStyle = color('--muted');
    ctx.strokeStyle = color('--line');
    ctx.setLineDash([]);
    ctx.textAlign = 'right';
    for (let value = 0; value <= ceiling; value += unit) {
      ctx.beginPath(); ctx.moveTo(firstX, y(value)); ctx.lineTo(lastX, y(value)); ctx.stroke();
      ctx.fillText(grid.format(value), firstX - 5, y(value) + 3);
    }
    ctx.textAlign = 'left';
    ctx.fillText('US$', firstX, 12);
    const years = width < 500 ? [2010, 2016, 2022, 2026] : [2010, 2013, 2016, 2019, 2022, 2026];
    years.forEach((year, i) => {
      const tick = i === years.length - 1 ? end : (year - 2010) * 12;
      ctx.textAlign = i === 0 ? 'left' : i === years.length - 1 ? 'right' : 'center';
      ctx.fillText(String(year), x(tick), bottom + 15);
    });

    const selected = Number(range.value);
    if (selected < end) {
      ctx.strokeStyle = color('--strong-line');
      ctx.beginPath(); ctx.moveTo(x(selected), top); ctx.lineTo(x(selected), bottom); ctx.stroke();
    }
    for (const line of visible) {
      ctx.strokeStyle = ctx.fillStyle = line.color;
      ctx.setLineDash(line.dash);
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x(0), y(line.values[0]));
      for (let i = 1; i <= selected; i++) ctx.lineTo(x(i), y(line.values[i]));
      ctx.stroke();
      ctx.beginPath(); ctx.arc(x(selected), y(line.values[selected]), 3.5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.setLineDash([]);
  }

  focus.disabled = false;
  focus.addEventListener('change', draw);
  makePlayer(id('cmp-history-play'), range, end, 42, 'Main baki', index => {
    id('cmp-history-month').value = dates[index];
    const readings = series.map(line => formatMoney(line.values[index]));
    series.forEach((line, i) => { id(`cmp-history-${line.key}`).value = readings[i]; });
    range.setAttribute('aria-valuetext', `${dates[index]}, lama ${readings[0]}, baharu ${readings[1]}, gandaan ${readings[2]}`);
    draw();
  });
  if ('ResizeObserver' in window) new ResizeObserver(draw).observe(canvas);
  else window.addEventListener('resize', draw);
})();
