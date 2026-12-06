(() => {
  "use strict";

  // These OHLC prices and indicator guides are illustrative. They do not read
  // the replay ledger or represent observed XAUUSD market history.
  const methods = {
    "207": {
      timeframe: "H4",
      setup: [
        [2299, 2308, 2296, 2306], [2306, 2321.5, 2304, 2317],
        [2317, 2319, 2310, 2312], [2312, 2317, 2308, 2315],
        [2315, 2319, 2311, 2318], [2318, 2320.7, 2314, 2320]
      ],
      entry: [2320, 2325, 2318.5, 2322],
      stop: 2314,
      target: 2371,
      swing: 2321.5,
      signal: "Cari swing high. Ask naik melalui aras pecah swing.",
      levels: "SL awal US$8 di bawah entry, TP US$49 di atasnya.",
      paths: {
        profit: {
          candles: [[2322, 2333, 2320.1, 2329], [2329, 2345, 2327, 2340],
            [2340, 2362, 2338, 2357], [2357, 2374, 2352, 2371.5]],
          move: "Pecah swing disusuli kenaikan ke arah TP.",
          close: "TP"
        },
        loss: {
          candles: [[2322, 2328, 2319, 2326], [2326, 2328, 2318, 2321],
            [2321, 2324, 2316, 2318], [2318, 2320, 2312, 2314]],
          move: "Pecah swing gagal bertahan dan harga turun semula.",
          close: "SL awal"
        }
      }
    },
    "036": {
      timeframe: "M15",
      setup: [
        [2317.2, 2318.7, 2316.7, 2318], [2318, 2319.5, 2317.5, 2319],
        [2319, 2320.7, 2318.9, 2320.2], [2320.2, 2321.7, 2319.9, 2321.3],
        [2321.3, 2323.1, 2320.9, 2322.6], [2322.6, 2325.1, 2322.3, 2324.6]
      ],
      entry: [2324.6, 2326.5, 2324.1, 2326],
      stop: 2320.69,
      guides: [
        ["EMA", "--chart-three", [2317.7, 2318.1, 2318.7, 2319.4, 2320.4, 2321.95, 2322.3]],
        ["SMA", "--chart-two", [2318.2, 2318.25, 2318.3, 2318.37, 2318.44, 2318.55, 2318.63]]
      ],
      signal: "EMA naik di atas SMA, MACD melebihi signal dan ADX 27 melepasi 22.",
      levels: "ATR contoh US$1.20. SL awal kira-kira US$5.31 di bawah entry.",
      paths: {
        profit: {
          candles: [[2326, 2330.4, 2325.7, 2330], [2330, 2332.7, 2329.3, 2332.2],
            [2332.2, 2335.1, 2331.7, 2334.7], [2334.7, 2335.0, 2328.9, 2329.2]],
          trail: [2324.69, 2326.89, 2329.39],
          move: "Stop ATR naik selepas candle ditutup. EA ini tiada TP tetap.",
          close: "Stop jejak ATR"
        },
        loss: {
          candles: [[2326, 2326.75, 2324.1, 2325.3], [2325.3, 2326, 2322.7, 2323.6],
            [2323.6, 2324.2, 2321.5, 2322.2], [2322.2, 2322.9, 2319.95, 2321.2]],
          trail: [2320.69, 2320.69, 2320.69],
          move: "Harga menurun. Stop ATR kekal pada aras awal.",
          close: "SL awal"
        }
      }
    },
    "203": {
      timeframe: "H1",
      setup: [
        [2334, 2335.5, 2332.1, 2333.1], [2333.1, 2334.2, 2331.1, 2332],
        [2332, 2333.1, 2330.2, 2331.4], [2331.4, 2332.8, 2329.8, 2330.7],
        [2330.7, 2332.2, 2329.6, 2330.4], [2330.4, 2335, 2329.9, 2334]
      ],
      entry: [2334, 2337.6, 2333.6, 2336],
      stop: 2330,
      target: 2363,
      guides: [
        ["KAMA", "--chart-three", [2333.0, 2332.6, 2332.2, 2331.7, 2331.1, 2331.7, 2332.1]],
        ["EMA200", "--chart-two", [2328.1, 2328.18, 2328.24, 2328.29, 2328.32, 2328.36, 2328.43]]
      ],
      signal: "KAMA mula naik. Harga di atas EMA200 dan ER 0.56 melepasi 0.45.",
      levels: "ATR contoh US$3. SL = 2 ATR, TP = 4.5× jarak SL.",
      paths: {
        profit: {
          candles: [[2336, 2342.1, 2334.1, 2340], [2340, 2349, 2338, 2347],
            [2347, 2358, 2345, 2355.5], [2355.5, 2365.4, 2353.9, 2362.7]],
          move: "Trend naik berterusan, menghampiri sasaran 4.5× SL.",
          close: "TP"
        },
        loss: {
          candles: [[2336, 2338, 2334.1, 2334.9], [2334.9, 2336.1, 2332.6, 2333.4],
            [2333.4, 2334.5, 2330.8, 2331.9], [2331.9, 2333, 2328.7, 2330.5]],
          move: "Harga berubah arah sebelum sampai ke sasaran.",
          close: "SL"
        }
      }
    }
  };

  const sellCopy = {
    "207": {
      signal: "Cari swing low. Bid turun melalui aras pecah swing.",
      levels: "SL awal US$8 di atas entry, TP US$49 di bawahnya.",
      profit: "Pecah swing disusuli penurunan ke arah TP.",
      loss: "Pecah swing gagal bertahan dan harga naik semula."
    },
    "036": {
      signal: "EMA menurun di bawah SMA, MACD di bawah signal dan ADX 27 melepasi 22.",
      levels: "ATR contoh US$1.20. SL awal kira-kira US$5.31 di atas entry.",
      profit: "Stop ATR turun selepas candle ditutup. EA ini tiada TP tetap.",
      loss: "Harga menaik. Stop ATR kekal pada aras awal."
    },
    "203": {
      signal: "KAMA mula turun. Harga di bawah EMA200 dan ER 0.56 melepasi 0.45.",
      levels: "ATR contoh US$3. SL = 2 ATR, TP = 4.5× jarak SL.",
      profit: "Trend turun berterusan, menghampiri sasaran 4.5× SL.",
      loss: "Harga naik semula sebelum sampai ke sasaran."
    }
  };

  const stageNames = ["Cari signal", "Masuk", "Gerak harga", "Keluar"];
  const visibleCounts = [6, 7, 10, 11];
  const money = new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  function scenario(id, outcome, side) {
    const method = methods[id];
    const path = method.paths[outcome];
    if (side === "BUY") return { method, path };

    const pivot = method.entry[3];
    const mirror = price => Number((2 * pivot - price).toFixed(2));
    const mirrorCandle = ([open, high, low, close]) => [mirror(open), mirror(low), mirror(high), mirror(close)];
    const copy = sellCopy[id];

    return {
      method: {
        timeframe: method.timeframe,
        setup: method.setup.map(mirrorCandle),
        entry: mirrorCandle(method.entry),
        stop: mirror(method.stop),
        target: method.target === undefined ? undefined : mirror(method.target),
        swing: method.swing === undefined ? undefined : mirror(method.swing),
        guides: method.guides?.map(([name, token, prices]) => [name, token, prices.map(mirror)]),
        signal: copy.signal,
        levels: copy.levels
      },
      path: {
        ...path,
        candles: path.candles.map(mirrorCandle),
        trail: path.trail?.map(mirror),
        move: copy[outcome]
      }
    };
  }

  function init() {
    const canvas = document.getElementById("cmp-candles");
    const play = document.getElementById("cmp-method-play");
    const range = document.getElementById("cmp-method-step");
    const message = document.getElementById("cmp-method-message");
    const selector = 'input[name="cmp-method"], input[name="cmp-outcome"], input[name="cmp-side"]';
    if (!canvas || !play || !range || !message) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const readSelection = name => document.querySelector('input[name="cmp-' + name + '"]:checked')?.value;
    let method, path, outcome, side, stage;
    let timer = null;

    function draw() {
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (width < 144 || height < 120) return;
      const scale = window.devicePixelRatio || 1;
      const pixelsWide = Math.round(width * scale);
      const pixelsHigh = Math.round(height * scale);
      if (canvas.width !== pixelsWide) canvas.width = pixelsWide;
      if (canvas.height !== pixelsHigh) canvas.height = pixelsHigh;
      ctx.setTransform(scale, 0, 0, scale, 0, 0);

      const style = getComputedStyle(canvas);
      const theme = (token, fallback) => style.getPropertyValue(token).trim() || fallback;
      const paper = theme("--paper", "#fffdfa");
      const ink = theme("--ink", "#242923");
      const muted = theme("--muted", "#5a6459");
      const grid = theme("--line", "#e0dbcf");
      const green = theme("--green", "#266044");
      const red = theme("--negative", "#9c3f34");
      const blue = theme("--chart-three", "#416986");
      const ochre = theme("--chart-two", "#a0612d");
      const font = theme("--body-font", "system-ui, sans-serif");
      const candles = [...method.setup, method.entry, ...path.candles];
      const shown = visibleCounts[stage];
      const target = method.target ?? method.stop;
      const low = Math.min(method.stop, target, ...candles.map(candle => candle[2]));
      const high = Math.max(method.stop, target, ...candles.map(candle => candle[1]));
      const step = Number(((high - low) / 4).toPrecision(1));
      const lowTick = Math.floor((low - step * 0.3) / step);
      const highTick = Math.ceil((high + step * 0.3) / step);
      const left = width < 330 ? 44 : 56;
      const right = width - (width < 330 ? 72 : 88);
      const top = 32;
      const bottom = height - 28;
      const column = (right - left) / candles.length;
      const x = index => left + (index + 0.5) * column;
      const y = price => bottom - (price / step - lowTick) * (bottom - top) / (highTick - lowTick);

      function line(x1, y1, x2, y2, color, dash = []) {
        ctx.strokeStyle = color;
        ctx.setLineDash(dash);
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      function level(price, name, color, from) {
        const row = y(price);
        line(from, row, right, row, color, [4, 4]);
        ctx.fillStyle = color;
        ctx.textAlign = "left";
        ctx.fillText(name, right + 5, row);
      }

      function mark(index, price, color) {
        ctx.fillStyle = paper;
        ctx.strokeStyle = color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(x(index), y(price), 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.lineWidth = 1;
      }

      ctx.fillStyle = paper;
      ctx.fillRect(0, 0, width, height);
      ctx.font = "11px " + font;
      ctx.textBaseline = "middle";
      ctx.textAlign = "left";
      ctx.fillStyle = ink;
      ctx.fillText("Contoh " + method.timeframe, 8, 13);
      ctx.textAlign = "right";
      ctx.fillStyle = muted;
      for (let tick = lowTick; tick <= highTick; tick += 1) {
        const price = tick * step;
        line(left, y(price), right, y(price), grid);
        ctx.fillText(Math.round(price).toLocaleString("en-US"), left - 6, y(price));
      }
      ctx.textAlign = "center";
      ctx.fillText("Urutan candle", (left + right) / 2, height - 12);

      if (method.swing) level(method.swing, side === "SELL" ? "Swing low" : "Swing high", ochre, left);
      if (stage >= 1) {
        const entry = method.entry[3];
        level(method.stop, "SL awal", red, x(6));
        if (method.target) level(method.target, "TP", green, x(6));
        if (!method.swing || Math.abs(y(method.swing) - y(entry)) > 11) level(entry, side, ink, x(6));
      }

      const candleWidth = Math.max(3, Math.min(14, column * 0.58));
      candles.slice(0, shown).forEach(([open, wickHigh, wickLow, close], index) => {
        const color = close >= open ? green : red;
        line(x(index), y(wickHigh), x(index), y(wickLow), color);
        ctx.fillStyle = color;
        ctx.fillRect(x(index) - candleWidth / 2, y(Math.max(open, close)), candleWidth,
          Math.max(1, Math.abs(y(open) - y(close))));
      });

      for (const [guideIndex, [name, token, values]] of (method.guides ?? []).entries()) {
        const color = theme(token, guideIndex === 0 ? blue : ochre);
        ctx.lineWidth = 1.75;
        for (let index = 1; index < Math.min(shown, values.length); index += 1)
          line(x(index - 1), y(values[index - 1]), x(index), y(values[index]), color);
        ctx.lineWidth = 1;
        ctx.fillStyle = color;
        ctx.textAlign = "left";
        ctx.fillText(name, width - 88 + guideIndex * 40, 13);
      }

      if (path.trail && stage >= 2) {
        const levels = [method.stop, ...path.trail];
        const tail = stage === 3 ? 10 : 9;
        for (let index = 1; index < levels.length; index += 1) {
          line(x(index + 5), y(levels[index - 1]), x(index + 6), y(levels[index - 1]), blue);
          line(x(index + 6), y(levels[index - 1]), x(index + 6), y(levels[index]), blue);
        }
        const last = levels.at(-1);
        line(x(9), y(last), x(tail), y(last), blue);
        if (last !== method.stop) level(last, "Stop ATR", blue, x(9));
      }

      if (stage >= 1) {
        mark(6, method.entry[3], ink);
        if (method.swing && Math.abs(y(method.swing) - y(method.entry[3])) <= 11) {
          ctx.fillStyle = ink;
          ctx.textAlign = "center";
          ctx.fillText(side, x(6), y(method.entry[3]) - 12);
        }
      }
      if (stage === 3) mark(10, exitPrice(), outcome === "profit" ? green : red);
    }

    function exitPrice() {
      return outcome === "profit" ? method.target ?? path.trail.at(-1) : method.stop;
    }

    function updateButton() {
      play.textContent = timer !== null ? "Jeda" : motion.matches
        ? (stage === stageNames.length - 1 ? "Ulang dari awal" : "Seterusnya")
        : (stage === stageNames.length - 1 ? "Main semula" : "Main contoh");
    }

    function seek(index) {
      stage = index;
      range.value = String(stage + 1);
      const entry = method.entry[3];
      const priceMove = exitPrice() - entry;
      const delta = side === "SELL" ? -priceMove : priceMove;
      const difference = (delta >= 0 ? "+US$" : "−US$") + money.format(Math.abs(delta));
      const result = side === "SELL"
        ? (delta >= 0 ? "Untung SELL " : "Rugi SELL ") + difference + " setiap auns sebelum kos."
        : difference + " pada harga.";
      const title = stage === 1 ? stageNames[stage] + " " + side : stageNames[stage];
      const description = [
        method.signal,
        "US$" + money.format(entry) + ". " + method.levels,
        path.move,
        path.close + " pada US$" + money.format(exitPrice()) + ". " + result
      ];
      message.value = title + " · " + description[stage];
      range.setAttribute("aria-valuetext", (stage + 1) + "/" + stageNames.length + ", " + title);
      draw();
      updateButton();
    }

    function pause() {
      if (timer !== null) clearInterval(timer);
      timer = null;
      updateButton();
    }

    function selectScenario() {
      const selected = readSelection("method");
      const id = Object.hasOwn(methods, selected) ? selected : "207";
      outcome = readSelection("outcome") === "loss" ? "loss" : "profit";
      side = readSelection("side") === "sell" ? "SELL" : "BUY";
      ({ method, path } = scenario(id, outcome, side));
      pause();
      seek(0);
    }

    range.min = "1";
    range.max = String(stageNames.length);
    range.step = "1";
    range.addEventListener("input", () => {
      pause();
      seek(range.valueAsNumber - 1);
    });
    play.addEventListener("click", () => {
      if (timer !== null) {
        pause();
        return;
      }
      if (motion.matches) {
        seek((stage + 1) % stageNames.length);
        return;
      }
      if (stage === stageNames.length - 1) seek(0);
      timer = setInterval(() => {
        seek(stage + 1);
        if (stage === stageNames.length - 1) pause();
      }, 1200);
      updateButton();
    });
    document.querySelectorAll(selector).forEach(input => input.addEventListener("change", selectScenario));
    motion.addEventListener("change", pause);
    document.addEventListener("visibilitychange", () => { if (document.hidden) pause(); });
    canvas.hidden = play.hidden = range.hidden = false;
    play.disabled = range.disabled = false;
    selectScenario();
    if ("ResizeObserver" in window) new ResizeObserver(draw).observe(canvas);
    else window.addEventListener("resize", draw);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, { once: true });
  else init();
})();
