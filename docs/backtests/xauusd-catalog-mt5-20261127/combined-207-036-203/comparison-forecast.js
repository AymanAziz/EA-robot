(() => {
  'use strict';

  const get = id => document.getElementById(id);
  const forecast = name => get(`cmp-forecast-${name}`);
  const form = forecast('form');
  const capital = get('cmp-capital');
  const version = forecast('version');
  const canvas = forecast('chart');
  const play = forecast('play');
  const range = forecast('range');
  const monthOutput = forecast('month');
  const values = ['p10', 'p50', 'p90'].map(forecast);
  const loss = forecast('loss');
  const zero = forecast('zero');
  const note = forecast('note');
  const error = forecast('error');
  if (!form || !capital || !version || !canvas || !play || !range || !monthOutput
      || values.some(output => !output) || !loss || !zero || !note || !error) return;

  const pathCount = 5000;
  const horizon = 12;
  const blockLength = 3;
  const playbackMonthMs = 550;
  const ctx = canvas.getContext('2d');
  const data = window.XAUUSD_COMPARISON_DATA?.forecast;
  const { months, old, other, h4PerLot } = data || {};
  const validData = Array.isArray(months) && months.length === 60
    && months.every((month, i) => /^\d{4}-(0[1-9]|1[0-2])$/.test(month) && (!i || month > months[i - 1]))
    && [old, other, h4PerLot].every(series => Array.isArray(series) && series.length === months.length && series.every(Number.isFinite));
  const knownVersions = new Set(['old', 'targeted', 'doubling']);
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const style = getComputedStyle(canvas);
  const css = property => style.getPropertyValue(property).trim();
  const moneyNumber = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const simpleNumber = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });
  const shortNumber = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 });
  const percentNumber = new Intl.NumberFormat('ms-MY', { style: 'percent', maximumFractionDigits: 2 });
  const money = amount => {
    if (amount > 0 && amount < 0.01) return `US$${amount.toPrecision(2)}`;
    return `US$${amount >= 1e12 ? amount.toExponential(2) : moneyNumber.format(amount)}`;
  };
  const count = amount => `${simpleNumber.format(amount)} / ${simpleNumber.format(pathCount)} (${percentNumber.format(amount / pathCount)})`;
  let result;
  let selected = horizon;
  let frame = null;
  let plot;

  function monthlyNet(choice, balance, sample) {
    if (choice === 'old') return old[sample];
    let lot = 0.10;
    if (choice === 'targeted') {
      if (balance >= 250) lot = 0.15;
      else if (balance >= 100) lot = 0.12;
    } else {
      for (let milestone = 40; balance >= milestone && lot < 100; milestone *= 2) {
        lot = Math.min(100, lot * 2);
      }
    }
    return other[sample] + h4PerLot[sample] * lot;
  }

  function simulate(start, choice) {
    const samples = Array.from({ length: horizon }, () => new Float64Array(pathCount));
    let randomState = 20261101;
    let below = 0;
    let depleted = 0;
    for (let path = 0; path < pathCount; path += 1) {
      let balance = start;
      for (let month = 0; month < horizon; month += blockLength) {
        // The same paired draws are used for every choice and starting amount.
        randomState = (Math.imul(1664525, randomState) + 1013904223) >>> 0;
        const first = Math.floor(randomState / 2 ** 32 * (months.length - blockLength + 1));
        for (let offset = 0; offset < blockLength; offset += 1) {
          if (balance > 0) balance = Math.max(0, balance + monthlyNet(choice, balance, first + offset));
          samples[month + offset][path] = balance;
        }
      }
      if (balance < start) below += 1;
      if (balance === 0) depleted += 1;
    }
    const lines = [[start], [start], [start]];
    for (const balances of samples) {
      balances.sort();
      [0.1, 0.5, 0.9].forEach((fraction, i) => {
        const rank = (pathCount - 1) * fraction;
        const belowRank = Math.floor(rank);
        lines[i].push(balances[belowRank] + (balances[belowRank + 1] - balances[belowRank]) * (rank - belowRank));
      });
    }
    return { lines, below, depleted };
  }

  function trace(line, x, y) {
    ctx.beginPath();
    ctx.moveTo(x(0), y(line[0]));
    for (let i = 1; i <= horizon; i += 1) ctx.lineTo(x(i), y(line[i]));
    ctx.stroke();
  }

  function drawFan(x, y, active) {
    const [low, mid, high] = result.lines;
    ctx.save();
    if (active && selected < horizon) {
      ctx.beginPath();
      ctx.rect(plot.left, plot.top, x(selected) - plot.left, plot.bottom - plot.top);
      ctx.clip();
    }
    ctx.fillStyle = ctx.strokeStyle = css('--chart-three');
    ctx.globalAlpha = active ? 0.23 : 0.08;
    ctx.beginPath();
    ctx.moveTo(x(0), y(high[0]));
    for (let i = 1; i <= horizon; i += 1) ctx.lineTo(x(i), y(high[i]));
    for (let i = horizon; i >= 0; i -= 1) ctx.lineTo(x(i), y(low[i]));
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = active ? 0.8 : 0.25;
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 3]);
    trace(high, x, y);
    trace(low, x, y);
    ctx.globalAlpha = active ? 1 : 0.25;
    ctx.strokeStyle = css('--forest');
    ctx.lineWidth = 2.6;
    ctx.setLineDash([]);
    trace(mid, x, y);
    ctx.restore();
  }

  function draw() {
    if (!ctx || !result) return;
    const { width, height } = canvas.getBoundingClientRect();
    if (width < 120 || height < 90) return;
    const ratio = window.devicePixelRatio || 1;
    const pixelWidth = Math.round(width * ratio);
    const pixelHeight = Math.round(height * ratio);
    if (canvas.width !== pixelWidth) canvas.width = pixelWidth;
    if (canvas.height !== pixelHeight) canvas.height = pixelHeight;
    ctx.setTransform(pixelWidth / width, 0, 0, pixelHeight / height, 0, 0);
    ctx.clearRect(0, 0, width, height);

    const maximum = Math.max(1, ...result.lines[2]);
    const magnitude = 10 ** Math.floor(Math.log10(maximum));
    const factor = [1, 2, 2.5, 5, 10].find(value => maximum / magnitude <= value) ?? 10;
    const rounded = factor * magnitude;
    const topValue = Number.isFinite(rounded) ? rounded : maximum;
    const axis = amount => amount >= 1e12 ? amount.toExponential(1)
      : amount >= 10000 ? shortNumber.format(amount) : simpleNumber.format(amount);
    const compact = width < 450;
    const axisLabels = Array.from({ length: 5 }, (_, i) => axis(i / 4 * topValue));
    ctx.font = `${compact ? 10 : 11}px ${css('--number-font')}`;
    const left = Math.ceil(Math.max(...['US$', ...axisLabels].map(label => ctx.measureText(label).width))) + 14;
    const right = width - 12;
    const top = 22;
    const bottom = height - 28;
    plot = { left, right, top, bottom };
    const x = index => left + (right - left) * index / horizon;
    const y = amount => bottom - amount / topValue * (bottom - top);
    const vertical = (position, color) => {
      ctx.strokeStyle = color;
      ctx.beginPath();
      ctx.moveTo(position, top);
      ctx.lineTo(position, bottom);
      ctx.stroke();
    };

    ctx.fillStyle = css('--muted');
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText('US$', left - 8, 11);
    ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i += 1) {
      const amount = i / 4 * topValue;
      const row = y(amount);
      ctx.strokeStyle = css(i === 0 ? '--strong-line' : '--line');
      ctx.beginPath();
      ctx.moveTo(left, row);
      ctx.lineTo(right, row);
      ctx.stroke();
      ctx.fillText(axisLabels[i], left - 8, row);
    }
    for (let i = 0; i <= horizon; i += width < 480 ? 4 : 3) {
      ctx.textAlign = i === 0 ? 'left' : i === horizon ? 'right' : 'center';
      const label = i === 0 ? 'Mula' : compact ? `${i} bln` : `Bulan ${i}`;
      ctx.fillText(label, x(i), bottom + 15);
      if (i < horizon) vertical(x(i), css('--line'));
    }

    vertical(x(selected), css('--strong-line'));
    ctx.lineJoin = ctx.lineCap = 'round';
    if (selected < horizon) drawFan(x, y, false);
    drawFan(x, y, true);
    ctx.beginPath();
    ctx.arc(x(selected), y(result.lines[1][selected]), 4, 0, 2 * Math.PI);
    ctx.fillStyle = css('--forest');
    ctx.fill();
    ctx.strokeStyle = css('--paper');
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }

  function updateButton() {
    play.textContent = motion.matches ? (selected === horizon ? 'Lihat bulan pertama' : 'Lihat tempoh penuh')
      : frame === null ? 'Main unjuran' : 'Jeda unjuran';
  }

  function showMonth(index) {
    selected = index;
    range.value = String(index);
    monthOutput.value = `Bulan ${index} daripada ${horizon}`;
    const amounts = result.lines.map(line => money(line[index]));
    values.forEach((output, i) => { output.value = amounts[i]; });
    range.setAttribute('aria-valuetext', `${monthOutput.value}, P10 ${amounts[0]}, P50 ${amounts[1]}, P90 ${amounts[2]}`);
    draw();
  }

  function stop() {
    if (frame !== null) window.cancelAnimationFrame(frame);
    frame = null;
    updateButton();
  }

  function seek(index) {
    showMonth(index);
    stop();
  }

  function refresh() {
    stop();
    const amount = Number(capital.value.trim());
    const choice = version.value;
    const validAmount = Number.isFinite(amount) && amount >= Number(capital.min);
    capital.setAttribute('aria-invalid', String(!validAmount));
    let message = '';
    if (!validAmount) message = 'Masukkan modal sekurang-kurangnya US$0.01.';
    else if (!knownVersions.has(choice)) message = 'Pilih versi yang mahu dilihat.';
    else if (!validData) message = 'Data sejarah 60 bulan untuk model belum tersedia.';
    error.textContent = message;
    error.hidden = !message;
    if (message) {
      if (!validAmount) capital.focus();
      return;
    }
    result = simulate(amount, choice);
    const name = version.selectedOptions[0].textContent.trim();
    note.textContent = `Model ${name} dengan modal ${money(amount)}. ${simpleNumber.format(pathCount)} laluan selama 12 bulan menggunakan data 60 bulan sejarah.`;
    loss.value = count(result.below);
    zero.value = count(result.depleted);
    play.disabled = range.disabled = false;
    seek(horizon);
  }

  form.noValidate = true;
  form.addEventListener('submit', event => {
    event.preventDefault();
    refresh();
  });
  range.min = '1';
  range.max = String(horizon);
  range.step = '1';
  range.addEventListener('input', () => seek(range.valueAsNumber));
  play.addEventListener('click', () => {
    if (motion.matches) {
      seek(selected === horizon ? 1 : horizon);
      return;
    }
    if (frame !== null) {
      stop();
      return;
    }
    if (selected === horizon) showMonth(1);
    const first = selected;
    let startTime;
    function advance(time) {
      startTime ??= time;
      const month = Math.min(horizon, first + Math.floor((time - startTime) / playbackMonthMs));
      if (month !== selected) showMonth(month);
      if (month === horizon) stop();
      else frame = window.requestAnimationFrame(advance);
    }
    frame = window.requestAnimationFrame(advance);
    updateButton();
  });
  canvas.addEventListener('click', event => {
    if (!plot) return;
    const bounds = canvas.getBoundingClientRect();
    const x = event.clientX - bounds.left;
    const y = event.clientY - bounds.top;
    if (x < plot.left || x > plot.right || y < plot.top || y > plot.bottom) return;
    seek(Math.max(1, Math.round((x - plot.left) * horizon / (plot.right - plot.left))));
  });
  motion.addEventListener('change', stop);
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
  for (const output of [monthOutput, ...values]) output.setAttribute('aria-live', 'off');
  play.disabled = range.disabled = true;
  if (window.ResizeObserver) new ResizeObserver(draw).observe(canvas);
  window.addEventListener('resize', draw);
  capital.value = capital.value || '20';
  version.value = 'targeted';
  refresh();
})();
