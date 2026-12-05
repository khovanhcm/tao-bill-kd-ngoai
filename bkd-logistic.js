/* Tạo Bill KD Ngoài – script chạy trong trang Logistic (TransportShipping).
   Nạp bằng bookmark. Nhận file từ trang https://khovanhcm.github.io/tao-bill-kd-ngoai/ qua postMessage,
   tự Import file → Upload → đọc kết quả → bấm "Tải file PDF chứng từ" → gửi kết quả về. */
(function () {
  'use strict';
  var TOOL_ORIGIN = 'https://khovanhcm.github.io';
  if (window.__bkdLogisticLoaded) { panel('Đã sẵn sàng. Dùng cửa sổ "Tạo Bill KD Ngoài" để gửi file.'); return; }
  window.__bkdLogisticLoaded = true;

  var busy = false;
  var sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  var vis = function (e) { return !!(e && e.offsetParent !== null); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  // ---------- bảng trạng thái nhỏ góc phải ----------
  function panel(text, kind) {
    var p = document.getElementById('bkd-panel');
    if (!p) {
      p = document.createElement('div');
      p.id = 'bkd-panel';
      p.style.cssText = 'position:fixed;right:12px;bottom:12px;z-index:2147483647;max-width:360px;background:#13306b;color:#fff;' +
        'font:14px/1.45 Arial,sans-serif;padding:10px 12px;border-radius:8px;border-top:4px solid #f7c600;box-shadow:0 4px 18px rgba(0,0,0,.35)';
      var x = document.createElement('span');
      x.textContent = '×'; x.title = 'Ẩn';
      x.style.cssText = 'float:right;cursor:pointer;margin-left:8px;font-size:18px;line-height:1';
      x.onclick = function () { p.style.display = 'none'; };
      p.appendChild(x);
      var b = document.createElement('div'); b.id = 'bkd-panel-body'; p.appendChild(b);
      document.body.appendChild(p);
    }
    p.style.display = 'block';
    p.style.borderTopColor = kind === 'err' ? '#ff5a5a' : kind === 'ok' ? '#3ddc84' : '#f7c600';
    document.getElementById('bkd-panel-body').innerHTML = '<b>Tạo Bill KD Ngoài</b><br>' + text;
  }

  function send(win, msg) { try { win.postMessage(msg, TOOL_ORIGIN); } catch (e) {} }

  async function waitFor(fn, ms, step) {
    var t0 = Date.now();
    while (Date.now() - t0 < ms) {
      var v; try { v = fn(); } catch (e) { v = null; }
      if (v) return v;
      await sleep(step || 300);
    }
    return null;
  }

  function ngDialog() {
    try { return window.angular.element(document.body).injector().get('ngDialog'); } catch (e) { return null; }
  }
  function closeDialogs() { var d = ngDialog(); if (d) try { d.closeAll(); } catch (e) {} }

  function onPage() { return /\/TranportVoucher\/TransportShipping/i.test(location.pathname); }

  function resultBox() {
    // popup kết quả: .import-summary đang hiển thị trong ngdialog
    var s = $$('.ngdialog .import-summary').filter(vis)[0];
    if (s) return { kind: 'summary', el: s.closest('.ngdialog') };
    var w = $$('.ngdialog [ng-click="ImportExcelWarningContinue()"]').filter(vis)[0];
    if (w) return { kind: 'warning', el: w.closest('.ngdialog') };
    var e = $$('.ngdialog .import-error-box').filter(function (x) { return vis(x) && x.textContent.trim(); })[0];
    if (e) return { kind: 'error', el: e.closest('.ngdialog') };
    return null;
  }

  function readResult(box) {
    var r = {};
    try { r = JSON.parse(JSON.stringify(window.angular.element(box).scope().model.ImportResult || {})); } catch (e) {}
    var nums = $$('.import-summary__item b', box).map(function (b) { return Number(b.textContent.replace(/\D/g, '')) || 0; });
    var out = {
      total: r.TotalCount != null ? r.TotalCount : nums[0],
      ok: r.SuccessCount != null ? r.SuccessCount : nums[1],
      fail: r.FailCount != null ? r.FailCount : nums[2],
      message: r.Message || (($$('.import-error-box span', box)[0] || {}).textContent || '').trim(),
      errors: []
    };
    var errs = Array.isArray(r.LstRowError) ? r.LstRowError : [];
    out.errorCount = errs.length;
    out.errors = errs.slice(0, 30).map(function (e) {
      if (typeof e === 'string') return e;
      var row = e.RowIndex || e.Row || e.STT || e.Index || '';
      var msg = e.ErrorMessage || e.Message || e.Error || e.Note || '';
      if (!msg) { var o = {}; Object.keys(e).forEach(function (k) { if (e[k] !== null && e[k] !== '' && typeof e[k] !== 'object') o[k] = e[k]; }); msg = JSON.stringify(o).slice(0, 300); }
      return (row ? 'Dòng ' + row + ': ' : '') + msg;
    });
    if (!out.errors.length && out.fail) {
      var tr = $$('table tr', box).filter(vis).slice(1, 31);
      out.errors = tr.map(function (t) { return t.innerText.replace(/\s+/g, ' ').slice(0, 300); });
    }
    return out;
  }

  async function runImport(data, reply) {
    var log = function (t, k) { panel(t, k); send(reply, { type: 'bkd-progress', runId: data.runId, text: t }); };
    if (!onPage()) throw new Error('Tab Logistic không ở trang TransportShipping.');
    if (!window.angular || !window.Dropzone) throw new Error('Trang Logistic chưa tải xong (thiếu angular/Dropzone). Tải lại trang và bấm bookmark lại.');

    log('1/5 Mở khung Import file…');
    closeDialogs(); await sleep(400);
    var openBtn = document.querySelector('a[ng-click="btnImportAddBill()"]') ||
      $$('a').filter(function (a) { return /Import (file|trực tiếp)/i.test(a.textContent); })[0];
    if (!openBtn) throw new Error('Không tìm thấy mục "Tạo mới → Import file". Giao diện Logistic có thể đã đổi.');
    openBtn.click();
    var modal = await waitFor(function () { var m = document.querySelector('.modal-import'); return vis(m) && m; }, 10000);
    if (!modal) throw new Error('Khung Import không mở ra.');

    log('2/5 Đưa file ' + data.fileName + ' (' + data.billCount + ' bill) vào khung import…');
    var dz = window.Dropzone.instances.filter(function (z) { return modal.contains(z.element); })[0] || window.Dropzone.instances[0];
    if (!dz) throw new Error('Không tìm thấy ô chọn file (Dropzone).');
    dz.removeAllFiles(true);
    await sleep(300);
    var file = new File([data.bytes], data.fileName, { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    dz.addFile(file);
    var ok = await waitFor(function () { return dz.files.length === 1 && dz.files[0].name === data.fileName; }, 8000);
    if (!ok) throw new Error('File chưa vào được khung import.');
    await sleep(800);

    log('3/5 Bấm Upload File, Logistic đang tạo bill…');
    closeDialogs();
    var up = $$('button[ng-click="btnUploadExcelFile()"]', modal).filter(vis)[0] ||
      $$('button', modal).filter(function (b) { return vis(b) && /Upload File/i.test(b.textContent); })[0];
    if (!up) throw new Error('Không thấy nút "Upload File".');
    up.click();

    var t0 = Date.now(), box = null, warned = false;
    while (Date.now() - t0 < 15 * 60 * 1000) {
      box = resultBox();
      if (box && box.kind === 'warning') {
        if (!warned) { warned = true; log('⚠ Logistic hiện cảnh báo (PO 561). Xem trên trang Logistic và tự bấm "Tạo bill" hoặc "Huỷ và sửa file".', 'err'); send(reply, { type: 'bkd-warning', runId: data.runId }); }
      } else if (box) break;
      await sleep(1500);
      if (Date.now() - t0 > 20000 && !box) log('3/5 Logistic đang xử lý… (' + Math.round((Date.now() - t0) / 1000) + ' giây)');
    }
    if (!box) throw new Error('Quá 15 phút chưa thấy kết quả. Kiểm tra trực tiếp trên trang Logistic.');
    await sleep(600);
    var res = readResult(box.el);
    res.matched = Number(res.total) === Number(data.billCount);

    if (res.ok > 0) {
      log('4/5 Tạo xong ' + res.ok + '/' + res.total + ' bill. Bấm "Tải file PDF chứng từ"…');
      var pdf = $$('[ng-click*="PrintLstTransportVoucher"]', box.el).filter(function (b) { return vis(b) && /PDF/i.test(b.textContent); })[0] ||
        $$('button,a', box.el).filter(function (b) { return vis(b) && /Tải file PDF/i.test(b.textContent); })[0];
      if (pdf) { pdf.click(); res.pdf = 'Đã bấm "Tải file PDF chứng từ" – PDF tải về máy theo cài đặt trình duyệt.'; }
      else res.pdf = 'Không thấy nút "Tải file PDF chứng từ".';
    } else res.pdf = 'Không có bill nào được tạo nên không tải PDF.';

    var kind = res.ok > 0 && !res.fail ? 'ok' : 'err';
    log('5/5 Kết quả: tổng ' + res.total + ' · thành công ' + res.ok + ' · thất bại ' + res.fail +
      (res.matched ? '' : ' · ⚠ số dòng Logistic đọc (' + res.total + ') khác số bill gửi (' + data.billCount + ')') + '<br>' + res.pdf, kind);
    return res;
  }

  window.addEventListener('message', async function (ev) {
    if (ev.origin !== TOOL_ORIGIN || !ev.data || typeof ev.data !== 'object') return;
    var d = ev.data, reply = ev.source;
    if (d.type === 'bkd-hello') {
      send(reply, { type: 'bkd-ready', page: onPage(), user: (($$('.dropdown-menu .la-user')[0] || {}).parentElement || {}).textContent || '' });
      return;
    }
    if (d.type === 'bkd-run') {
      if (busy) { send(reply, { type: 'bkd-result', runId: d.runId, error: 'Đang chạy một lượt khác, chờ xong rồi gửi lại.' }); return; }
      busy = true;
      try {
        var res = await runImport(d, reply);
        send(reply, Object.assign({ type: 'bkd-result', runId: d.runId }, res));
      } catch (e) {
        panel('Lỗi: ' + (e && e.message || e), 'err');
        send(reply, { type: 'bkd-result', runId: d.runId, error: String(e && e.message || e) });
      } finally { busy = false; }
    }
  });

  panel(onPage()
    ? 'Đã kết nối. Trong cửa sổ "Tạo Bill KD Ngoài": import file → chọn KTT → bấm <b>Tạo bill trên Logistic</b>.'
    : 'Bạn đang không ở trang TransportShipping. Mở <a style="color:#f7c600" href="/TranportVoucher/TransportShipping">Quản lý chứng từ vận chuyển</a> rồi bấm bookmark lại.', onPage() ? '' : 'err');
})();
