(() => {
  'use strict';

  const element = id => document.getElementById('five-year-' + id);
  const integer = new Intl.NumberFormat('en-US');
  const amount = new Intl.NumberFormat('en-US', {minimumFractionDigits: 4, maximumFractionDigits: 4});
  const statuses = new Map([
    ['completed', '5 tahun lengkap'], ['stopout', 'Stop-out disahkan'], ['running', 'Sedang diuji'],
    ['scope_excluded', 'Ujian skop selesai · EA dikecualikan'],
    ['blocked_symbol', 'Simbol lain di luar skop'], ['blocked_data', 'Data replay belum lengkap'], ['failed', 'Percubaan gagal'],
    ['unverified', 'Perlu disemak'], ['pending', 'Dalam giliran']
  ]);
  const pageSize = 25;
  let page = 0;
  let rows = [];
  let techniques = new Map();
  let linkedReplay = false;

  function node(tag, text, className) {
    const result = document.createElement(tag);
    if (text != null) result.textContent = text;
    if (className) result.className = className;
    return result;
  }

  function normalizeId(id) {
    return 'EA' + String(id).replace(/^EA-?/i, '').padStart(4, '0');
  }

  function normalizeSearch(text) {
    return text.replace(/\bea-?(\d{1,4})\b/gi, (_, digits) => normalizeId(digits)).toLocaleLowerCase();
  }

  function values(list) {
    return Array.isArray(list) ? list.filter(Boolean).join(' · ') : list || '';
  }

  function money(value) {
    if (value == null) return '—';
    const n = Number(value);
    return (n < 0 ? '−' : n > 0 ? '+' : '') + amount.format(Math.abs(n));
  }

  function moneyCell(value) {
    return node('td', money(value), 'num' + (Number(value) > 0 ? ' positive' : Number(value) < 0 ? ' negative' : ''));
  }

  function status(row) {
    if (row.status === 'stopout' && !row.fullTape) return 'Stop-out awal disahkan';
    if (row.status === 'completed' && row.stopoutCloses > 0) return '5 tahun lengkap · stop-out direkodkan';
    return statuses.get(row.status) || 'Perlu disemak';
  }

  function nameFor(row, profile) {
    return row.name || profile?.name || row.source?.split('/').at(-1) || row.id;
  }

  function usesOverride(row) {
    return row.symbolPolicy === 'xauusd_only_override' || Object.keys(row.symbolOverrides || {}).length > 0;
  }

  function scopeLabel(row) {
    if (!row.symbolScopeVerified) return '';
    return usesOverride(row) ? 'XAUUSD sahaja · konfigurasi diubah' : 'XAUUSD sahaja · konfigurasi asal';
  }

  function showProgress(snapshot) {
    const counts = Object.fromEntries(Array.from(statuses.keys(), key => [key, 0]));
    for (const row of rows) counts[row.status]++;
    const approved = rows.filter(row => row.symbolScopeVerified);
    const complete = approved.filter(row => row.fullTape).length;
    const qualifying = rows.filter(row => row.passes).length;
    const fullWithNet = approved.filter(row => row.fullTape && row.net != null).sort((a, b) => Number(a.net) - Number(b.net));
    const extremes = element('extremes');
    if (fullWithNet.length) {
      const lowest = fullWithNet[0], highest = fullWithNet.at(-1);
      const result = row => (row.catalogId || row.id) + ' ' + money(row.net) + ' US$';
      extremes.textContent = 'Dalam replay 60 bulan · P&L tertinggi ' + result(highest) + ' · terendah ' + result(lowest);
    }
    extremes.hidden = !fullWithNet.length;
    const fields = [
      ['Liputan 60 bulan', complete + '/' + rows.length], ['EA dengan stop-out', approved.filter(row => row.stopoutCloses > 0).length],
      ['Dalam giliran / aktif', counts.pending + counts.running],
      ['Sedang diuji', counts.running], ['Data belum lengkap', counts.blocked_data],
      ['Dikecualikan selepas ujian skop', counts.scope_excluded],
      ['Simbol lain di luar skop', counts.blocked_symbol], ['Gagal atau perlu semak', counts.failed + counts.unverified],
      ['12/12 dalam ≥1 tahun', approved.filter(row => row.allPositiveYears > 0).length], ['Capai sasaran 5 tahun', qualifying]
    ];
    element('counts').replaceChildren(...fields.map(([label, number]) => {
      const item = node('div');
      item.append(node('dt', label), node('dd', number));
      return item;
    }));
    const generated = snapshot.generatedUtc?.slice(0, 19).replace('T', ' ');
    element('updated').textContent = generated ? 'Diterbitkan ' + generated + ' UTC' : '';
  }

  function searchText(row) {
    const profile = techniques.get(row.id);
    return normalizeSearch([row.id, row.catalogId, nameFor(row, profile), row.repository, row.source, row.timeframe,
      row.scopeExclusion?.blockedSymbol,
      status(row), scopeLabel(row), values(profile?.methods), values(profile?.indicators), values(profile?.conditions)]
      .filter(Boolean).join(' '));
  }

  function render() {
    const query = normalizeSearch(element('search').value.trim());
    const filter = element('status').value;
    const sort = element('sort').value;
    const words = query ? query.split(/\s+/) : [];
    const priority = Array.from(statuses.keys());
    const matches = rows.filter(row => {
      if (!words.every(word => row.search.includes(word))) return false;
      if (filter === 'xauusd-native') return row.symbolScopeVerified && !usesOverride(row);
      if (filter === 'xauusd-override') return row.symbolScopeVerified && usesOverride(row);
      if (filter === 'profit') return row.symbolScopeVerified && Number(row.net) > 0;
      if (filter === 'target') return row.passes;
      if (filter === 'all-positive') return row.symbolScopeVerified && row.allPositiveYears > 0;
      if (filter === 'stopout') return row.symbolScopeVerified && row.stopoutCloses > 0;
      return !filter || row.status === filter;
    });
    const numericSort = {net:'net', worst:'net', months:'positiveMonths', 'all-positive':'allPositiveYears'}[sort];
    matches.sort((a, b) => {
      if (numericSort) {
        const key = numericSort;
        const missing = Number(!a.symbolScopeVerified || a[key] == null) - Number(!b.symbolScopeVerified || b[key] == null);
        if (missing) return missing;
        if (a.symbolScopeVerified && b.symbolScopeVerified && a[key] != null && Number(a[key]) !== Number(b[key])) {
          return (sort === 'worst' ? 1 : -1) * (Number(a[key]) - Number(b[key]));
        }
      }
      if (sort === 'status' && a.status !== b.status) return priority.indexOf(a.status) - priority.indexOf(b.status);
      return a.id.localeCompare(b.id);
    });
    const lastPage = Math.max(0, Math.ceil(matches.length / pageSize) - 1);
    page = Math.min(page, lastPage);
    const begin = page * pageSize;
    const visible = matches.slice(begin, begin + pageSize);
    const body = element('rows');
    const count = integer.format(matches.length);
    element('range').textContent = matches.length ? `${begin + 1}–${begin + visible.length} daripada ${count} EA` : '0 EA sepadan';
    element('page').textContent = matches.length ? `Halaman ${page + 1}/${lastPage + 1}` : '';
    element('prev').disabled = page === 0;
    element('next').disabled = page >= lastPage;
    if (!visible.length) {
      const tr = node('tr');
      const td = node('td', rows.length ? 'Tiada EA sepadan dengan carian atau status ini.' : 'Data lima tahun belum diterbitkan.', 'empty');
      td.colSpan = 8;
      tr.append(td);
      body.replaceChildren(tr);
      return;
    }
    body.replaceChildren(...visible.map(row => {
      const tr = node('tr');
      const profile = techniques.get(row.id);
      const title = node('td');
      const button = node('button', nameFor(row, profile), 'drill-link');
      button.type = 'button';
      button.addEventListener('click', () => {
        linkedReplay = false;
        showDetails(row, profile);
      });
      title.append(button);
      if (values(profile?.methods)) title.append(node('p', values(profile.methods), 'small'));
      const state = node('td', status(row), row.stopoutCloses > 0 ? 'negative' : '');
      const scope = scopeLabel(row);
      if (scope) state.append(node('p', scope, 'small'));
      if (row.scopeExclusion) state.append(node('p',
        row.observedMonths + ' bulan · ' + row.scopeExclusion.deals + ' trade', 'small'));
      const approved = row.symbolScopeVerified;
      const months = approved && row.observedMonths != null ? row.positiveMonths + '/' + row.observedMonths : '—';
      const years = approved && row.annual ? row.annual.filter(year => year.passes).length + '/5' : '—';
      const allPositive = approved && row.allPositiveYears != null ? row.allPositiveYears + '/5' : '—';
      tr.append(node('td', row.catalogId || row.id, 'five-year-id'), title, state, moneyCell(approved ? row.net : null),
        node('td', months, 'num'), node('td', (approved && row.drawdown) || '—', 'num'), node('td', allPositive, 'num'), node('td', years, 'num'));
      return tr;
    }));
  }

  function link(href, label) {
    if (!href || typeof href !== 'string') return null;
    try {
      const url = new URL(href, document.baseURI);
      if (!['https:', 'http:', 'file:'].includes(url.protocol)) return null;
      const anchor = node('a', label);
      anchor.href = url.href;
      anchor.target = '_blank';
      anchor.rel = 'noopener';
      return anchor;
    } catch (error) {
      return null;
    }
  }

  function detailsList(entries) {
    const dl = node('dl', null, 'row-details');
    for (const [key, value] of Object.entries(entries || {})) {
      if (value == null || value === '') continue;
      const row = node('div');
      const display = typeof value === 'object' ? JSON.stringify(value, null, 2) : value;
      row.append(node('dt', key), node('dd', display));
      dl.append(row);
    }
    return dl;
  }

  function detailTable(headers, rows, label) {
    const scroll = node('div', null, 'table-scroll');
    scroll.tabIndex = 0;
    scroll.setAttribute('role', 'region');
    scroll.setAttribute('aria-label', label);
    const table = node('table'), head = node('thead'), headRow = node('tr'), body = node('tbody');
    for (const label of headers) {
      const header = node('th', label);
      header.scope = 'col';
      headRow.append(header);
    }
    head.append(headRow);
    for (const cells of rows) {
      const row = node('tr');
      row.append(...cells);
      body.append(row);
    }
    table.append(head, body);
    scroll.append(table);
    return scroll;
  }

  function tradeDetails(profile) {
    const section = node('details');
    const trading = profile.trade_deals.totals, other = profile.non_trade_deals.totals;
    section.append(node('summary', 'Buka pecahan lejar deal dan order MT5'), node('p',
      'Amaun dalam sen AS daripada lejar asal, sebelum caj tambahan US$0.10 setiap auns. Deposit disenaraikan dengan deal bukan dagangan.', 'small'));
    const groups = [
      {label: 'Jumlah deal dagangan', ...trading},
      ...profile.trade_deals.groups.map(group => ({label: [group.direction, group.side].filter(Boolean).join(' · '), ...group})),
      {label: 'Jumlah deal bukan dagangan', ...other},
      ...profile.non_trade_deals.groups.map(group => ({label: [group.direction, group.type].filter(Boolean).join(' · '), ...group}))
    ];
    section.append(detailTable(
      ['Deal', 'Bilangan', 'Lot', 'Untung / rugi', 'Komisen', 'Swap', 'Fi', 'Jumlah tunai', 'Pertama (UTC)', 'Terakhir (UTC)'],
      groups.map(group => [
        node('td', group.label), node('td', integer.format(group.count), 'num'), node('td', group.lots, 'num'),
        ...['profit', 'commission', 'swap', 'fee', 'cash_native'].map(key => node('td', group[key], 'num')),
        node('td', group.first_time || '—'), node('td', group.last_time || '—')
      ]), 'Pecahan lejar deal MT5'));
    if (profile.orders.count) {
      section.append(node('h3', 'Order MT5 mengikut jenis dan status'), detailTable(
        ['Jenis', 'Status', 'Bilangan'], profile.orders.type_states.map(order => [
          node('td', order.type), node('td', order.state), node('td', integer.format(order.count), 'num')
        ]), 'Jenis dan status order MT5'));
    }
    const events = Object.entries({
      open: 'Pembukaan', exit: 'Penutupan', reversal: 'Pembalikan', other: 'Lain-lain'
    }).filter(([event]) => profile.comments[event]?.deal_count);
    if (events.length) {
      section.append(node('h3', 'Komen paling kerap dalam lejar deal'), detailTable(
        ['Peristiwa', 'Komen MT5', 'Bilangan'], events.flatMap(([event, label]) => {
          const info = profile.comments[event];
          const counts = info.top.map(item => [node('td', label), node('td', item.comment || 'Kosong'),
            node('td', integer.format(item.count), 'num')]);
          if (info.omitted_deal_count) counts.push([node('td', label),
            node('td', integer.format(info.omitted_label_count) + ' komen lain'), node('td', integer.format(info.omitted_deal_count), 'num')]);
          return counts;
        }), 'Komen daripada lejar deal MT5'));
    }
    return section;
  }

  function journalDetails(journal) {
    const section = node('details');
    const coverage = journal.coverage;
    section.append(node('summary', 'Buka diagnostik jurnal MT5'), detailsList({
      'Permintaan ditolak yang direkodkan': journal.rejected_requests,
      'Liputan jurnal': coverage.status,
      'Segmen dianalisis / disimpan': integer.format(coverage.parsed_segments) + ' / ' + integer.format(coverage.segments),
      'Baris jurnal dianalisis': integer.format(coverage.native_rows),
      'Baris kegagalan yang belum dikelaskan': coverage.unclassified_failure_rows
    }));
    if (journal.by_action_reason.length) section.append(detailTable(
      ['Tindakan', 'Sebab daripada MT5', 'Bilangan', 'Pertama (UTC)', 'Terakhir (UTC)'],
      journal.by_action_reason.map(item => [
        node('td', item.action), node('td', item.reason), node('td', integer.format(item.count), 'num'),
        node('td', item.first_simulated_time || '—'), node('td', item.last_simulated_time || '—')
      ]), 'Sebab penolakan dalam jurnal MT5'));
    return section;
  }

  function showDetails(row, profile) {
    element('detail-title').textContent = (row.catalogId || row.id) + ' · ' + nameFor(row, profile);
    const body = element('detail-body');
    const started = row.startedUtc ? ' · bermula ' + row.startedUtc.slice(0, 19).replace('T', ' ') + ' UTC' : '';
    body.replaceChildren(node('p', status(row) + started + (row.reason ? ' · ' + row.reason : ''), 'small'));
    if (row.status === 'blocked_data') body.append(node('p',
      'Butiran data pada percubaan ini direkodkan di atas. Skop replay semasa menggunakan XAUUSD sahaja.', 'small'));
    if (row.status === 'blocked_symbol') body.append(node('p', 'Replay dalam kajian ini terhad kepada XAUUSD.', 'small'));

    const links = (row.links || []).map(file => link(file.path, file.label));
    links.push(link(profile?.detailsHref, 'Analisis kaedah dan syarat asal'),
      link(profile?.sourceUrl || row.sourceUrl, 'Kod sumber asal'),
      link(row.publicPreviousReport, 'Data MT5 12 bulan (ZIP)'));
    const available = links.filter(Boolean);
    if (available.length) {
      const nav = node('nav', null, 'five-year-tabs');
      nav.setAttribute('aria-label', 'Bukti EA');
      nav.append(...available);
      body.append(nav);
    }

    const info = {
      Repositori: row.repository, Kod: profile?.sourcePath || row.source, Timeframe: profile?.timeframe || row.timeframe,
      'Petunjuk kaedah dalam kod': values(profile?.methods), 'Indikator dalam kod': values(profile?.indicators),
      Syarat: values(profile?.conditions),
      'Asal profil teknik': values(profile?.provenance)
    };
    body.append(detailsList(info));
    const exclusion = row.scopeExclusion;
    if (exclusion) {
      body.append(node('h3', 'Resit MT5 ujian skop'), detailsList({
        'Bulan replay disahkan': exclusion.observedMonths,
        'Tick XAUUSD diproses / dijangka': integer.format(exclusion.ticks) + ' / ' + integer.format(row.expectedTicks),
        'Deal dagangan': exclusion.deals,
        'Harga yang diperlukan preset asal': 'EURUSD (' + exclusion.blockedSymbol + ')'
      }));
    }
    const variant = row.variantProvenance;
    const attempted = row.variantAttempted === true;
    const settingsTitle = attempted ? 'Tetapan percubaan MT5 terdahulu' : {
      pending: 'Tetapan dicadangkan untuk replay XAUUSD',
      running: 'Tetapan replay XAUUSD yang sedang berjalan'
    }[row.status];
    if (settingsTitle && !row.symbolScopeVerified && variant?.status === 'supported' && variant.inputs) {
      body.append(node('h3', settingsTitle));
      if (variant.reason) body.append(node('p', variant.reason, 'small'));
      body.append(detailsList(variant.inputs));
    }
    const audit = row.symbolAudit || {};
    const showAudit = attempted ? Object.keys(audit).length > 0 : row.symbolAudit || scopeLabel(row) || usesOverride(row);
    if (showAudit) {
      const auditTitle = attempted ? 'Simbol direkodkan dalam percubaan MT5' : 'Audit skop XAUUSD';
      body.append(node('h3', auditTitle), detailsList({
        Konfigurasi: scopeLabel(row), 'Simbol tick': values(audit.tick_symbols), 'Simbol deal': values(audit.trade_symbols),
        'Simbol order': values(audit.order_symbols), 'Simbol sejarah': values(audit.history_symbols),
        'Simbol luar skop': values(row.outsideSymbols),
        'Override XAUUSD sahaja': usesOverride(row) ? row.symbolOverrides : null,
        'Asal binari varian': attempted ? null : variant
      }));
    }
    if (row.annual?.length && !row.symbolScopeVerified) body.append(node('p',
      'Angka lejar terdahulu dipaparkan sebagai bukti. Prestasi hanya masuk kedudukan selepas audit XAUUSD sahaja lulus.', 'small'));
    if (row.annual?.length) {
      body.append(node('h3', 'Ringkasan Nov–Okt'), detailTable(
        ['Tempoh', 'P&L bersih (US$)', 'Bulan positif', 'Sasaran tahunan'], row.annual.map(year => [
          node('td', year.from + ' hingga ' + year.to), moneyCell(year.net),
          node('td', year.positiveMonths + '/' + year.observedMonths, 'num'),
          node('td', year.observedUntilUtc || year.observedMonths < 12 ? 'Tempoh separa' : year.passes ? 'Lulus' : 'Gagal')
        ]), 'P&L tahunan'));
      const monthly = node('details');
      monthly.append(node('summary', 'Buka ' + row.months.length + ' bulan P&L dan baki'), detailTable(
        ['Bulan UTC', 'Baki awal (US$)', 'P&L bersih (US$)', 'Baki akhir (US$)', 'Trade ditutup'], row.months.map(month => [
          node('td', month.observedUntilUtc ? month.month + ' · separa hingga ' + month.observedUntilUtc : month.month),
          moneyCell(month.start), moneyCell(month.net), moneyCell(month.end), node('td', integer.format(month.closes), 'num')
        ]), 'P&L mengikut bulan'));
      body.append(monthly);
      const regimes = row.entryRegimes;
      if (regimes?.status === 'matched') {
        const positions = node('details');
        const coverage = integer.format(regimes.matchedPositions) + ' posisi dipadankan dengan ' +
          integer.format(regimes.matchedCloses) + ' daripada ' + integer.format(regimes.reportedCloses) + ' fill penutupan.';
        positions.append(node('summary', 'Buka P&L posisi mengikut candle M15 semasa entry'), node('p', coverage +
          ' Keadaan menggunakan candle M15 terakhir yang lengkap sebelum setiap fill pembukaan.' +
          ' Jadual menunjukkan P&L direalisasi selepas caj bagi posisi yang ditutup.', 'small'), detailTable(
          ['Keadaan', 'Arah relatif', 'Sisi', 'Posisi', 'Menang', 'Rugi', 'Pulang modal', 'P&L bersih (US$)'],
          regimes.buckets.map(bucket => [
            node('td', bucket.state), node('td', bucket.alignment), node('td', bucket.side),
            node('td', integer.format(bucket.positions), 'num'), node('td', integer.format(bucket.winning_positions), 'num'),
            node('td', integer.format(bucket.losing_positions), 'num'), node('td', integer.format(bucket.flat_positions), 'num'),
            moneyCell(bucket.net_usd)
          ]), 'P&L posisi mengikut candle semasa entry'));
        body.append(positions);
      } else if (regimes?.status === 'no_trades') {
        body.append(node('p', 'Tiada dagangan direkodkan dalam replay ini untuk analisis candle semasa entry.', 'small'));
      } else if (regimes?.status === 'unattributed') {
        body.append(node('p', 'P&L posisi belum dapat dipadankan dengan candle semasa entry.' +
          (regimes.reason ? ' ' + regimes.reason : ''), 'small'));
      }
      if (row.conditions?.length) {
        const conditions = node('details');
        conditions.append(node('summary', 'Buka ringkasan keadaan harga pada waktu fill'), node('p',
          'Keadaan menggunakan candle M15 terakhir yang lengkap sebelum setiap fill. Tunai dan caj dikira pada waktu masing-masing direkodkan. Nilai ini mengukur keadaan pada masa tunai direalisasi.', 'small'), detailTable(
          ['Keadaan', 'Arah relatif', 'Sisi', 'Fill masuk', 'Fill keluar', 'P&L (US$)'], row.conditions.map(condition => [
            node('td', condition.state), node('td', condition.alignment), node('td', condition.side),
            node('td', condition.entry_fills, 'num'), node('td', condition.exit_fills, 'num'), moneyCell(condition.net_cash_usd)
          ]), 'Keadaan candle dan fill'));
        body.append(conditions);
      }
      body.append(node('h3', 'Resit MT5'), detailsList({
        'Tick diproses / dijangka': integer.format(row.ticks) + ' / ' + integer.format(row.expectedTicks),
        'Deal stop-out': row.stopoutCloses, 'P&L bersih selepas caj (US$)': money(row.net), ...row.metrics
      }));
    }
    if (row.tradeProfile) body.append(tradeDetails(row.tradeProfile));
    if (row.journalDiagnostics) body.append(journalDetails(row.journalDiagnostics));
    if (row.archiveSha256 || row.scopeExclusion) {
      const proof = node('details');
      proof.append(node('summary', 'Buka pengenalan kod, binari dan bukti'), detailsList({
        'Commit sumber': row.sourceCommit, 'SHA-256 kod': row.sourceSha256,
        'SHA-256 binari diuji': row.binarySha256,
        'SHA-256 binari rujukan 12 bulan': row.archivedBinarySha256,
        'SHA-256 lejar deal': row.dealSha256, 'SHA-256 lejar order': row.orderSha256,
        'SHA-256 arkib MT5': row.archiveSha256 || row.scopeExclusion?.archiveSha256
      }));
      body.append(proof);
    }
    const settings = row.nativeInputs || profile?.settings;
    if (settings && Object.keys(settings).length) {
      const section = node('details');
      section.append(node('summary', row.nativeInputs ? 'Buka tetapan efektif replay 5 tahun' : 'Buka tetapan rujukan 12 bulan'), detailsList(settings));
      body.append(section);
    }
    if (!element('details').open) element('details').showModal();
  }

  function openLinkedReplay() {
    const id = new URLSearchParams(location.hash.slice(1)).get('five-year');
    const row = rows.find(row => row.id === id);
    if (!row) {
      if (linkedReplay) element('details').close();
      linkedReplay = false;
      return;
    }
    linkedReplay = true;
    document.getElementById('dialog')?.close();
    element('title').scrollIntoView();
    showDetails(row, techniques.get(row.id));
  }

  function loadSnapshot() {
    const snapshot = window.XAUUSD_FIVE_YEAR_RESULTS;
    if (!Array.isArray(snapshot?.rows)) {
      element('updated').textContent = 'Data lima tahun belum tersedia. Cuba Kemas kini keputusan.';
      render();
      return;
    }
    techniques = new Map(Object.entries(window.XAUUSD_FIVE_YEAR_TECHNIQUES || {}).map(([id, info]) => [normalizeId(id), info]));
    rows = snapshot.rows.map(row => ({...row, search: searchText(row)}));
    const download = element('download');
    download.hidden = !snapshot.summaryCsv;
    if (snapshot.summaryCsv) download.href = snapshot.summaryCsv;
    showProgress(snapshot);
    render();
  }

  function refreshScript(file) {
    return new Promise((resolve, reject) => {
      const script = node('script');
      script.src = 'five-year/' + file + '?v=' + Date.now();
      script.onload = () => { script.remove(); resolve(); };
      script.onerror = () => { script.remove(); reject(new Error(file)); };
      document.head.append(script);
    });
  }

  element('refresh').addEventListener('click', async () => {
    element('refresh').disabled = true;
    element('updated').textContent = 'Memuatkan keputusan…';
    const [result] = await Promise.allSettled([refreshScript('results.js'), refreshScript('techniques.js')]);
    if (result.status === 'fulfilled') loadSnapshot();
    else element('updated').textContent = 'Kemas kini belum tersedia. Keputusan terakhir masih dipaparkan.';
    element('refresh').disabled = false;
  });
  element('search').addEventListener('input', () => { page = 0; render(); });
  for (const id of ['status', 'sort']) element(id).addEventListener('change', () => { page = 0; render(); });
  element('prev').addEventListener('click', () => { page--; render(); });
  element('next').addEventListener('click', () => { page++; render(); });
  loadSnapshot();
  openLinkedReplay();
  window.addEventListener('hashchange', openLinkedReplay);
  document.addEventListener('click', event => {
    const fragment = event.target.closest('a[href^="#five-year="]')?.getAttribute('href');
    if (fragment !== location.hash || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    openLinkedReplay();
  });
})();
