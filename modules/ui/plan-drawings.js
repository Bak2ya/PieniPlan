/* Local drawing draft using existing House controls and guarded document commits. */
(() => {
  'use strict';
  const root = globalThis.PieniPlanModules = globalThis.PieniPlanModules || {};
  function create(port) {
    let overlay = null, previous = null;
    const L = (ko, en) => port.language() === 'ko' ? ko : en;
    function close() { overlay?.remove(); overlay = null; if (previous?.isConnected) previous.focus({ preventScroll: true }); }
    function open(floorId) {
      const floor = port.state.floors.find(f => f.id === floorId); if (!floor) return false;
      close(); previous = document.activeElement;
      overlay = document.createElement('div'); overlay.className = 'feature-backdrop';
      const box = document.createElement('section'); box.className = 'feature-dialog drawing-dialog'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', L('도면 설정', 'Drawing settings'));
      overlay.append(box); document.body.append(overlay);
      const title = document.createElement('h2'); title.textContent = box.getAttribute('aria-label'); box.append(title);
      if (floor.referenceSourcesOmitted) {
        const note=document.createElement('p'); note.className='settings-section-copy';
        note.textContent=L('원본 도면과 참조 자료는 프로젝트 (.pprj)에서 열 수 있습니다.', 'Open the project (.pprj) for original drawings and references.');
        box.append(note);
      }
      function field(key, label, type = 'text') {
        const row = document.createElement('label'); row.className = 'settings-row';
        const text = document.createElement('span'); text.className = 'settings-row-label'; text.textContent = label;
        const operation = document.createElement('span'); operation.className = 'settings-operation';
        const input = document.createElement(type === 'select' ? 'select' : 'input'); if (type !== 'select') input.type = type;
        input.id = 'drawing90-' + key; input.className = type === 'select' ? 'select-input' : 'text-input'; input.setAttribute('aria-label', label);
        operation.append(input); row.append(text, operation); box.append(row); return input;
      }
      function option(select, value, label) { const o = document.createElement('option'); o.value = value; o.textContent = label; select.append(o); return o; }
      const name = field('name', L('도면 이름', 'Drawing name')); name.maxLength = 255; name.value = floor.name;
      const level = field('level', L('층 연결', 'Floor link'), 'select'); option(level, '', L('층 연결 없음', 'No floor linked'));
      for (const item of port.state.drawingModel?.levels || []) if (item.buildingId === floor.buildingId) option(level, item.id, item.name);
      option(level, '__new__', L('새 층 연결…', 'Create level…')); level.value = floor.levelId || '';
      const levelName = field('levelName', L('새 층 이름', 'New level name')); levelName.maxLength = 255; levelName.closest('label').hidden = true;
      level.onchange = () => { levelName.closest('label').hidden = level.value !== '__new__'; if (level.value === '__new__') levelName.focus(); };
      const status = document.createElement('p'); status.setAttribute('role', 'status'); status.className = 'settings-section-copy'; box.append(status);
      const actions = document.createElement('div'); actions.className = 'text-style-actions'; box.append(actions);
      const cancel = document.createElement('button'); cancel.type = 'button'; cancel.className = 'small-button'; cancel.textContent = L('취소', 'Cancel'); cancel.onclick = close;
      const apply = document.createElement('button'); apply.type = 'button'; apply.className = 'small-button primary'; apply.textContent = L('적용', 'Apply'); apply.id = 'drawing90-apply';
      apply.onclick = () => {
        try { port.commit({floorId,name:name.value.trim(),levelId:level.value,levelName:levelName.value.trim()}); close(); }
        catch(error){ status.textContent=port.error(error); }
      };
      actions.append(cancel, apply);
      if (!floor.baseDrawingId) {
        const lineage = document.createElement('button'); lineage.type = 'button'; lineage.className = 'small-button'; lineage.textContent = L('공간 분할·통합 관계 기록…', 'Record space split/merge…');
        lineage.onclick = () => openLineage(floor.id); actions.prepend(lineage);
      }
      overlay.onclick = e => { if (e.target === overlay) close(); };
      overlay.onkeydown = e => {
        e.stopPropagation();
        if (e.key === 'Escape') { e.preventDefault(); close(); }
        if (e.key === 'Tab') { const items = [...box.querySelectorAll('button,input,select')].filter(el => !el.disabled && el.getClientRects().length), i = items.indexOf(document.activeElement); if (e.shiftKey && i <= 0) { e.preventDefault(); items.at(-1)?.focus(); } else if (!e.shiftKey && i === items.length - 1) { e.preventDefault(); items[0]?.focus(); } }
      };
      name.focus(); name.select(); return true;
    }
    function openLineage(floorId) {
      close(); previous = document.activeElement;
      overlay = document.createElement('div'); overlay.className = 'feature-backdrop';
      const box = document.createElement('section'); box.className = 'feature-dialog drawing-dialog'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', L('공간 계승 관계', 'Space lineage')); overlay.append(box); document.body.append(overlay);
      const heading = document.createElement('h2'); heading.textContent = box.getAttribute('aria-label');
      const note = document.createElement('p'); note.className = 'settings-section-copy'; note.textContent = L('벽과 새 공간을 먼저 작성한 뒤 기존 공간과 새 공간의 관계를 기록하세요. 기존 공간 표시는 종료하고 ID를 보존합니다. 벽 형상이나 시설관리 이력은 변경하지 않습니다.', 'Create the new boundaries and spaces first, then identify their predecessors. Parent space labels are retired with IDs retained. Wall geometry and facility business history are unchanged.'); box.append(heading, note);
      const kind = document.createElement('select'); kind.className = 'select-input'; kind.setAttribute('aria-label', L('관계 유형', 'Lineage kind'));
      for (const [id, label] of [['split', L('분할 · 1개 → 여러 공간', 'Split · one → several')], ['merge', L('통합 · 여러 공간 → 1개', 'Merge · several → one')]]) { const o = document.createElement('option'); o.value = id; o.textContent = label; kind.append(o); } box.append(kind);
      const spaces = port.state.objects.filter(o => o.type === 'space' && o.floorId === floorId), retired = (port.state.drawingModel?.retiredSpaceUuids || []).filter(id => port.state.drawingModel?.spaceOrigins?.[id] === floorId);
      function choices(label, items) { const fieldset = document.createElement('fieldset'), legend = document.createElement('legend'); legend.textContent = label; fieldset.append(legend); const inputs = []; for (const item of items) { const row = document.createElement('label'); row.className = 'settings-check-row'; const input = document.createElement('input'); input.type = 'checkbox'; input.value = item.id; row.append(input, document.createTextNode(item.name + ' · ' + item.id)); fieldset.append(row); inputs.push(input); } box.append(fieldset); return () => inputs.filter(x => x.checked).map(x => x.value); }
      const parents = choices(L('기존 공간', 'Parent spaces'), [...spaces.map(o => ({ id: o.spaceUuid, name: o.name || o.id })), ...retired.map(id => ({ id, name: L('종료된 공간', 'Retired space') }))]), children = choices(L('새 공간', 'Child spaces'), spaces.map(o => ({ id: o.spaceUuid, name: o.name || o.id })));
      const status = document.createElement('p'); status.setAttribute('role', 'status'); box.append(status);
      const actions = document.createElement('div'); actions.className = 'text-style-actions'; const cancel = document.createElement('button'); cancel.className = 'small-button'; cancel.textContent = L('취소', 'Cancel'); cancel.onclick = close;
      const apply = document.createElement('button'); apply.className = 'small-button primary'; apply.textContent = L('관계 기록', 'Record lineage'); apply.onclick = () => { try { port.lineage({ drawingId: floorId, kind: kind.value, parents: parents(), children: children() }); close(); } catch (e) { status.textContent = port.error(e); } }; actions.append(cancel, apply); box.append(actions); overlay.onkeydown = e => { e.stopPropagation(); if (e.key === 'Escape') close(); }; cancel.focus();
    }
    function summary(floor) {
      if (!floor?.baseDrawingId) return null;
      const wrap = document.createElement('div'); wrap.className = 'drawing-reference-summary'; wrap.dataset.baseDrawingId = floor.baseDrawingId;
      const base = port.state.floors.find(f => f.id === floor.baseDrawingId), status = root.planDrawings.referenceStatus(port.state, floor), rev = root.planDrawings.record(port.state, floor.baseDrawingId);
      const text = document.createElement('div'); text.className = 'settings-section-copy'; text.textContent = L('기준 · ', 'Base · ') + (base?.name || floor.baseDrawingId) + ' · ' + ({ current: L('현재 리비전', 'Current revision'), changed: L('기준 변경 · 영향 확인 필요', 'Base changed · review local placement'), missing: L('기준 누락 · 고유 요소 유지', 'Missing base · local elements retained') }[status] || status) + (rev ? ' r' + floor.baseRevision + ' → r' + rev.revision : ''); wrap.append(text);
      if (status === 'changed' && rev?.delta) { const delta = document.createElement('div'); delta.className = 'settings-section-copy'; delta.textContent = L('기준 비교 · ', 'Base delta · ') + '+' + rev.delta.added.length + ' / ~' + rev.delta.modified.length + ' / −' + rev.delta.deleted.length + L(' · 고유 요소의 위치·공간 관계를 확인하세요.', ' · Review local placement and space relations.'); wrap.append(delta); }
      const actions = document.createElement('div'); actions.className = 'floor-toolbar';
      const settings = document.createElement('button'); settings.className = 'small-button'; settings.textContent = L('도면 설정', 'Drawing settings'); settings.onclick = () => open(floor.id); actions.append(settings);
      if (base) { const go = document.createElement('button'); go.className = 'small-button'; go.textContent = L('기준 도면 열기', 'Open base drawing'); go.onclick = () => port.activate(base.id); actions.append(go); }
      if (status === 'changed') { const review = document.createElement('button'); review.className = 'small-button'; review.textContent = L('변경 확인 기록', 'Acknowledge drawing change'); review.onclick = () => port.acknowledge(floor.id); actions.append(review); }
      wrap.append(actions); return wrap;
    }
    return { open, close, summary };
  }
  root.planDrawingUI = Object.freeze({ create });
})();
