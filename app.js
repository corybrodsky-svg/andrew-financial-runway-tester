(function () {
  "use strict";

  const storageKey = "andrew-runway-demo-v1";
  const sections = Array.from(document.querySelectorAll(".page-section"));
  const nav = document.getElementById("sectionNav");
  const toast = document.getElementById("toast");
  const today = startOfDay(new Date());

  const demoState = {
    cashOnHand: 4200,
    protectedBuffer: 1200,
    coverThroughDate: toInputDate(addDays(today, 37)),
    bills: [
      { id: uid(), name: "Demo rent", amount: 1450, dueDay: 1, repeat: "monthly" },
      { id: uid(), name: "Demo utilities", amount: 180, dueDay: 12, repeat: "monthly" },
      { id: uid(), name: "Demo phone", amount: 85, dueDay: 18, repeat: "monthly" },
      { id: uid(), name: "Demo internet", amount: 70, dueDay: 22, repeat: "monthly" },
      { id: uid(), name: "Demo car insurance", amount: 110, dueDay: 28, repeat: "monthly" }
    ],
    income: [
      { id: uid(), name: "Demo paycheck", amount: 1850, nextDate: toInputDate(addDays(today, 5)), repeat: "biweekly" },
      { id: uid(), name: "Demo side project", amount: 450, nextDate: toInputDate(addDays(today, 21)), repeat: "one-time" }
    ],
    cards: [
      { id: uid(), name: "Demo card A", minimum: 90, dueDay: 15, repeat: "monthly" },
      { id: uid(), name: "Demo card B", minimum: 65, dueDay: 25, repeat: "monthly" }
    ],
    moves: [
      { id: uid(), name: "Pay utilities after paycheck clears", amount: 180, status: "planned" },
      { id: uid(), name: "Call card A before due date", amount: 90, status: "planned" },
      { id: uid(), name: "Hold buffer untouched", amount: 1200, status: "done" }
    ]
  };

  let state = loadState();
  let lastSummary = "";

  init();

  function init() {
    buildNav();
    bindStaticInputs();
    bindActionButtons();
    bindFeedback();
    renderAll();
  }

  function buildNav() {
    sections.forEach((section) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "nav-button";
      button.textContent = section.dataset.sectionTitle;
      button.dataset.target = section.id;
      button.addEventListener("click", () => showSection(section.id));
      nav.appendChild(button);
    });
  }

  function showSection(sectionId) {
    sections.forEach((section) => section.classList.toggle("active", section.id === sectionId));
    Array.from(nav.children).forEach((button) => {
      button.classList.toggle("active", button.dataset.target === sectionId);
    });
  }

  function bindStaticInputs() {
    const cashInputs = [byId("setupCash"), byId("cashOnHand")];
    const bufferInputs = [byId("setupBuffer"), byId("protectedBuffer")];
    const coverInput = byId("setupCoverDate");

    cashInputs.forEach((input) => {
      input.addEventListener("input", () => {
        state.cashOnHand = cleanMoney(input.value);
        syncScalarInputs();
        saveAndRender();
      });
    });

    bufferInputs.forEach((input) => {
      input.addEventListener("input", () => {
        state.protectedBuffer = cleanMoney(input.value);
        syncScalarInputs();
        saveAndRender();
      });
    });

    coverInput.addEventListener("input", () => {
      state.coverThroughDate = coverInput.value || toInputDate(addDays(today, 30));
      saveAndRender();
    });

    byId("quickSetupForm").addEventListener("submit", (event) => {
      event.preventDefault();
      saveAndRender();
      showSection("dashboard");
      showToast("Runway updated.");
    });
  }

  function bindActionButtons() {
    byId("resetDemoButton").addEventListener("click", () => {
      state = cloneDemoState();
      localStorage.setItem(storageKey, JSON.stringify(state));
      renderAll();
      showToast("Fake demo data restored.");
    });

    byId("addBillButton").addEventListener("click", () => {
      state.bills.push({ id: uid(), name: "New demo bill", amount: 100, dueDay: 15, repeat: "monthly" });
      saveAndRender();
    });

    byId("addIncomeButton").addEventListener("click", () => {
      state.income.push({ id: uid(), name: "New demo income", amount: 500, nextDate: toInputDate(addDays(today, 10)), repeat: "one-time" });
      saveAndRender();
    });

    byId("addCardButton").addEventListener("click", () => {
      state.cards.push({ id: uid(), name: "New demo card", minimum: 50, dueDay: 20, repeat: "monthly" });
      saveAndRender();
    });

    byId("addMoveButton").addEventListener("click", () => {
      state.moves.push({ id: uid(), name: "New money move", amount: 0, status: "planned" });
      saveAndRender();
    });

    byId("copySummaryButton").addEventListener("click", async () => {
      await copyText(lastSummary, "Runway summary copied.");
    });

    byId("simulatorForm").addEventListener("submit", (event) => {
      event.preventDefault();
      renderScenario();
    });
  }

  function bindFeedback() {
    ["feedbackClear", "feedbackConfusing", "feedbackUseful", "feedbackUseAgain"].forEach((id) => {
      byId(id).addEventListener("input", renderFeedbackReport);
    });

    byId("copyFeedbackButton").addEventListener("click", async () => {
      renderFeedbackReport();
      await copyText(byId("feedbackReport").value, "Feedback report copied.");
    });
  }

  function renderAll() {
    syncScalarInputs();
    showSection(document.querySelector(".page-section.active")?.id || "start");
    renderTables();
    renderMoves();
    renderDashboard();
    renderCalendar();
    renderScenario(true);
    renderFeedbackReport();
  }

  function syncScalarInputs() {
    byId("setupCash").value = state.cashOnHand;
    byId("cashOnHand").value = state.cashOnHand;
    byId("setupBuffer").value = state.protectedBuffer;
    byId("protectedBuffer").value = state.protectedBuffer;
    byId("setupCoverDate").value = state.coverThroughDate;
  }

  function renderTables() {
    renderBillRows();
    renderIncomeRows();
    renderCardRows();
  }

  function renderBillRows() {
    const table = byId("billsTable");
    table.innerHTML = "";
    state.bills.forEach((bill) => {
      const row = table.insertRow();
      row.appendChild(inputCell(bill.name, (value) => { bill.name = value || "Demo bill"; }, "text"));
      row.appendChild(inputCell(bill.amount, (value) => { bill.amount = cleanMoney(value); }, "number"));
      row.appendChild(inputCell(bill.dueDay, (value) => { bill.dueDay = clampDay(value); }, "number"));
      row.appendChild(selectCell(bill.repeat, ["one-time", "monthly"], (value) => { bill.repeat = value; }));
      row.appendChild(removeCell(() => {
        state.bills = state.bills.filter((item) => item.id !== bill.id);
      }));
    });
  }

  function renderIncomeRows() {
    const table = byId("incomeTable");
    table.innerHTML = "";
    state.income.forEach((income) => {
      const row = table.insertRow();
      row.appendChild(inputCell(income.name, (value) => { income.name = value || "Demo income"; }, "text"));
      row.appendChild(inputCell(income.amount, (value) => { income.amount = cleanMoney(value); }, "number"));
      row.appendChild(inputCell(income.nextDate, (value) => { income.nextDate = value || toInputDate(today); }, "date"));
      row.appendChild(selectCell(income.repeat, ["one-time", "weekly", "biweekly", "monthly"], (value) => { income.repeat = value; }));
      row.appendChild(removeCell(() => {
        state.income = state.income.filter((item) => item.id !== income.id);
      }));
    });
  }

  function renderCardRows() {
    const table = byId("cardsTable");
    table.innerHTML = "";
    state.cards.forEach((card) => {
      const row = table.insertRow();
      row.appendChild(inputCell(card.name, (value) => { card.name = value || "Demo card"; }, "text"));
      row.appendChild(inputCell(card.minimum, (value) => { card.minimum = cleanMoney(value); }, "number"));
      row.appendChild(inputCell(card.dueDay, (value) => { card.dueDay = clampDay(value); }, "number"));
      row.appendChild(selectCell(card.repeat, ["one-time", "monthly"], (value) => { card.repeat = value; }));
      row.appendChild(removeCell(() => {
        state.cards = state.cards.filter((item) => item.id !== card.id);
      }));
    });
  }

  function inputCell(value, onChange, type) {
    const cell = document.createElement("td");
    const input = document.createElement("input");
    input.type = type;
    input.value = value;
    if (type === "number") {
      input.step = "1";
      input.min = "0";
    }
    input.addEventListener("input", () => {
      onChange(input.value);
      saveAndRefresh();
    });
    cell.appendChild(input);
    return cell;
  }

  function selectCell(value, choices, onChange) {
    const cell = document.createElement("td");
    const select = document.createElement("select");
    choices.forEach((choice) => {
      const option = document.createElement("option");
      option.value = choice;
      option.textContent = sentenceCase(choice);
      option.selected = choice === value;
      select.appendChild(option);
    });
    select.addEventListener("change", () => {
      onChange(select.value);
      saveAndRefresh();
    });
    cell.appendChild(select);
    return cell;
  }

  function removeCell(onRemove) {
    const cell = document.createElement("td");
    const button = document.createElement("button");
    button.type = "button";
    button.className = "danger-button";
    button.setAttribute("aria-label", "Remove row");
    button.textContent = "Remove";
    button.addEventListener("click", () => {
      onRemove();
      saveAndRender();
    });
    cell.appendChild(button);
    return cell;
  }

  function renderMoves() {
    const list = byId("movesList");
    list.innerHTML = "";
    state.moves.forEach((move) => {
      const card = document.createElement("article");
      card.className = "move-card";
      card.innerHTML = `
        <div class="move-top">
          <strong>${escapeHtml(move.name)}</strong>
          <span>${money(move.amount)}</span>
        </div>
      `;
      const fields = document.createElement("div");
      fields.className = "move-fields";
      fields.appendChild(labelWrap("Move", textInput(move.name, (value) => { move.name = value || "Money move"; })));
      fields.appendChild(labelWrap("Amount", numberInput(move.amount, (value) => { move.amount = cleanMoney(value); })));
      fields.appendChild(labelWrap("Status", statusSelect(move.status, (value) => { move.status = value; })));
      fields.appendChild(removeMoveButton(move.id));
      card.appendChild(fields);
      list.appendChild(card);
    });
  }

  function textInput(value, onChange) {
    const input = document.createElement("input");
    input.type = "text";
    input.value = value;
    input.addEventListener("input", () => {
      onChange(input.value);
      saveAndRefresh();
    });
    return input;
  }

  function numberInput(value, onChange) {
    const input = document.createElement("input");
    input.type = "number";
    input.min = "0";
    input.step = "25";
    input.value = value;
    input.addEventListener("input", () => {
      onChange(input.value);
      saveAndRefresh();
    });
    return input;
  }

  function statusSelect(value, onChange) {
    const select = document.createElement("select");
    ["planned", "done", "skip"].forEach((choice) => {
      const option = document.createElement("option");
      option.value = choice;
      option.textContent = sentenceCase(choice);
      option.selected = value === choice;
      select.appendChild(option);
    });
    select.addEventListener("change", () => {
      onChange(select.value);
      saveAndRefresh();
    });
    return select;
  }

  function labelWrap(text, control) {
    const label = document.createElement("label");
    label.textContent = text;
    label.appendChild(control);
    return label;
  }

  function removeMoveButton(id) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "danger-button";
    button.textContent = "Remove";
    button.addEventListener("click", () => {
      state.moves = state.moves.filter((move) => move.id !== id);
      saveAndRender();
    });
    return button;
  }

  function renderDashboard() {
    const summary = calculateSummary();
    lastSummary = createSummaryText(summary);

    byId("metricAvailable").textContent = money(summary.availableCash);
    byId("metricBuffer").textContent = money(state.protectedBuffer);
    byId("metricMustPay").textContent = money(summary.mustPay);
    byId("metricIncome").textContent = money(summary.expectedIncome);
    byId("metricGap").textContent = money(summary.gapSurplus);
    byId("metricDays").textContent = String(summary.daysCovered);
    byId("metricBillCount").textContent = `${summary.outflows.length} due item${summary.outflows.length === 1 ? "" : "s"}`;
    byId("metricIncomeCount").textContent = `${summary.inflows.length} income event${summary.inflows.length === 1 ? "" : "s"}`;
    byId("metricGapLabel").textContent = `Through ${formatDate(summary.coverDate)}`;
    byId("metricCoverageDate").textContent = summary.coveredThrough ? `Covered through ${formatDate(summary.coveredThrough)}` : "Gap starts today";
    byId("meterTarget").textContent = formatDate(summary.coverDate);
    byId("meterPercent").textContent = `${summary.coverPercent}%`;
    byId("meterFill").style.width = `${summary.coverPercent}%`;
    byId("nextMove").textContent = summary.nextMove;

    const status = byId("runwayStatus");
    status.textContent = summary.status;
    status.className = "status-pill";
    if (summary.statusKind === "warning") status.classList.add("warning");
    if (summary.statusKind === "danger") status.classList.add("danger");

    const upcoming = byId("upcomingEvents");
    upcoming.innerHTML = "";
    summary.events.slice(0, 6).forEach((event) => {
      const row = document.createElement("div");
      row.className = "event-row";
      row.innerHTML = `
        <div>
          <strong>${escapeHtml(event.name)}</strong>
          <span>${formatDate(event.date)} - ${event.kind}</span>
        </div>
        <strong>${event.amount >= 0 ? "+" : ""}${money(event.amount)}</strong>
      `;
      upcoming.appendChild(row);
    });

    if (!summary.events.length) {
      upcoming.innerHTML = "<p>No cash events before the target date.</p>";
    }
  }

  function renderCalendar() {
    const summary = calculateSummary();
    const list = byId("calendarList");
    list.innerHTML = "";
    summary.events.forEach((event) => {
      const card = document.createElement("article");
      card.className = `calendar-card ${event.amount >= 0 ? "inflow" : "outflow"}`;
      card.innerHTML = `
        <div>
          <strong>${escapeHtml(event.name)}</strong>
          <span>${formatDate(event.date)} - ${event.kind}</span>
        </div>
        <strong>${event.amount >= 0 ? "+" : ""}${money(event.amount)}</strong>
      `;
      list.appendChild(card);
    });
    if (!summary.events.length) {
      list.innerHTML = "<p>No events are currently inside the runway window.</p>";
    }
  }

  function renderScenario(resetOnly) {
    const extraCash = cleanMoney(byId("simExtraCash").value);
    const extraIncome = cleanMoney(byId("simExtraIncome").value);
    const delayDays = Math.max(0, Number(byId("simDelayBills").value || 0));
    const cutSpending = cleanMoney(byId("simCutSpending").value);
    const base = calculateSummary();
    const scenario = calculateSummary({ extraCash, extraIncome, delayDays, cutSpending });
    const delta = scenario.gapSurplus - base.gapSurplus;
    const result = byId("simResult");

    if (resetOnly && extraCash === 0 && extraIncome === 0 && delayDays === 0 && cutSpending === 0) {
      result.innerHTML = `
        <p class="eyebrow">Scenario result</p>
        <h3>No scenario run yet</h3>
        <p>Enter a change and run the what-if.</p>
      `;
      return;
    }

    result.innerHTML = `
      <p class="eyebrow">Scenario result</p>
      <h3>${scenario.status}</h3>
      <p>${escapeHtml(scenario.nextMove)}</p>
      <strong>${delta >= 0 ? "+" : ""}${money(delta)}</strong>
      <p>Projected scenario gap/surplus: ${money(scenario.gapSurplus)}.</p>
    `;
  }

  function renderFeedbackReport() {
    const summary = calculateSummary();
    const lines = [
      "Andrew Financial Runway Tester Feedback",
      "Fake demo data only",
      "",
      `Runway status: ${summary.status}`,
      `Cover-through date: ${formatDate(summary.coverDate)}`,
      `Projected gap/surplus: ${money(summary.gapSurplus)}`,
      `Next safest move: ${summary.nextMove}`,
      "",
      `What felt clear: ${byId("feedbackClear").value}`,
      `What felt confusing: ${byId("feedbackConfusing").value}`,
      `What would make this more useful: ${byId("feedbackUseful").value}`,
      `Would use again: ${byId("feedbackUseAgain").value}`
    ];
    byId("feedbackReport").value = lines.join("\n");
  }

  function calculateSummary(options = {}) {
    const startDate = today;
    const coverDate = parseDate(state.coverThroughDate);
    const availableCash = Math.max(0, Number(state.cashOnHand) + (options.extraCash || 0) - Number(state.protectedBuffer));
    const inflows = expandIncome(startDate, coverDate);
    if (options.extraIncome) {
      inflows.push({
        date: coverDate,
        name: "What-if extra income",
        amount: options.extraIncome,
        kind: "income"
      });
    }

    const billOutflows = expandBills(startDate, coverDate, options.delayDays || 0);
    const cardOutflows = expandCards(startDate, coverDate, options.delayDays || 0);
    const outflows = billOutflows.concat(cardOutflows);
    if (options.cutSpending) {
      outflows.push({
        date: coverDate,
        name: "What-if spending cut",
        amount: -Math.abs(options.cutSpending),
        kind: "savings"
      });
    }

    const expectedIncome = sum(inflows.map((item) => item.amount));
    const mustPay = sum(outflows.map((item) => Math.abs(item.amount))) - Math.abs(options.cutSpending || 0);
    const gapSurplus = availableCash + expectedIncome - Math.max(0, mustPay);
    const events = inflows.concat(outflows)
      .sort((a, b) => a.date - b.date || b.amount - a.amount);
    const coverage = calculateCoverage(availableCash, events, coverDate);
    const coverPercent = calculateCoverPercent(startDate, coverDate, coverage.coveredThrough);
    const statusInfo = getStatus(gapSurplus, coverage.daysCovered, daysBetween(startDate, coverDate));

    return {
      availableCash,
      expectedIncome,
      mustPay: Math.max(0, mustPay),
      gapSurplus,
      inflows,
      outflows,
      events,
      coverDate,
      coveredThrough: coverage.coveredThrough,
      daysCovered: coverage.daysCovered,
      coverPercent,
      status: statusInfo.label,
      statusKind: statusInfo.kind,
      nextMove: getNextMove(gapSurplus, availableCash, expectedIncome, outflows, coverDate)
    };
  }

  function expandBills(startDate, coverDate, delayDays) {
    return state.bills.flatMap((bill) => {
      const dates = bill.repeat === "monthly"
        ? monthlyDates(Number(bill.dueDay), startDate, coverDate)
        : [nextDueDate(Number(bill.dueDay), startDate)].filter((date) => date <= coverDate);
      return dates.map((date) => ({
        date: addDays(date, delayDays),
        name: bill.name,
        amount: -Math.abs(Number(bill.amount || 0)),
        kind: "bill"
      })).filter((event) => event.date <= coverDate);
    });
  }

  function expandCards(startDate, coverDate, delayDays) {
    return state.cards.flatMap((card) => {
      const dates = card.repeat === "monthly"
        ? monthlyDates(Number(card.dueDay), startDate, coverDate)
        : [nextDueDate(Number(card.dueDay), startDate)].filter((date) => date <= coverDate);
      return dates.map((date) => ({
        date: addDays(date, delayDays),
        name: card.name,
        amount: -Math.abs(Number(card.minimum || 0)),
        kind: "card minimum"
      })).filter((event) => event.date <= coverDate);
    });
  }

  function expandIncome(startDate, coverDate) {
    return state.income.flatMap((income) => {
      const first = parseDate(income.nextDate);
      const dates = recurringDates(first, startDate, coverDate, income.repeat);
      return dates.map((date) => ({
        date,
        name: income.name,
        amount: Math.abs(Number(income.amount || 0)),
        kind: "income"
      }));
    });
  }

  function recurringDates(firstDate, startDate, coverDate, repeat) {
    const dates = [];
    if (repeat === "monthly") {
      let cursor = new Date(firstDate.getFullYear(), firstDate.getMonth(), firstDate.getDate());
      while (cursor < startDate) {
        cursor = addMonths(cursor, 1);
      }
      while (cursor <= coverDate) {
        dates.push(startOfDay(cursor));
        cursor = addMonths(cursor, 1);
      }
      return dates;
    }

    const step = repeat === "weekly" ? 7 : repeat === "biweekly" ? 14 : 0;
    if (!step) {
      return firstDate >= startDate && firstDate <= coverDate ? [firstDate] : [];
    }

    let cursor = startOfDay(firstDate);
    while (cursor < startDate) cursor = addDays(cursor, step);
    while (cursor <= coverDate) {
      dates.push(cursor);
      cursor = addDays(cursor, step);
    }
    return dates;
  }

  function monthlyDates(dueDay, startDate, coverDate) {
    const dates = [];
    let cursor = new Date(startDate.getFullYear(), startDate.getMonth(), 1);
    const end = new Date(coverDate.getFullYear(), coverDate.getMonth(), 1);
    while (cursor <= end) {
      const date = new Date(cursor.getFullYear(), cursor.getMonth(), Math.min(dueDay, daysInMonth(cursor)));
      if (date >= startDate && date <= coverDate) dates.push(startOfDay(date));
      cursor = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1);
    }
    return dates;
  }

  function nextDueDate(dueDay, startDate) {
    let date = new Date(startDate.getFullYear(), startDate.getMonth(), Math.min(dueDay, daysInMonth(startDate)));
    if (date < startDate) {
      const nextMonth = new Date(startDate.getFullYear(), startDate.getMonth() + 1, 1);
      date = new Date(nextMonth.getFullYear(), nextMonth.getMonth(), Math.min(dueDay, daysInMonth(nextMonth)));
    }
    return startOfDay(date);
  }

  function calculateCoverage(startingCash, events, coverDate) {
    let balance = startingCash;
    let coveredThrough = today;
    for (const event of events) {
      balance += event.amount;
      if (balance < 0) {
        return {
          coveredThrough: addDays(event.date, -1),
          daysCovered: Math.max(0, daysBetween(today, addDays(event.date, -1)))
        };
      }
      coveredThrough = event.date;
    }
    return {
      coveredThrough: coverDate,
      daysCovered: Math.max(0, daysBetween(today, coverDate))
    };
  }

  function calculateCoverPercent(startDate, coverDate, coveredThrough) {
    const total = Math.max(1, daysBetween(startDate, coverDate));
    const covered = Math.max(0, daysBetween(startDate, coveredThrough));
    return Math.min(100, Math.round((covered / total) * 100));
  }

  function getStatus(gapSurplus, daysCovered, targetDays) {
    if (gapSurplus >= 0) return { label: "On track", kind: "good" };
    if (daysCovered >= Math.max(1, targetDays * 0.7)) return { label: "Close gap", kind: "warning" };
    return { label: "Needs action", kind: "danger" };
  }

  function getNextMove(gapSurplus, availableCash, expectedIncome, outflows, coverDate) {
    if (gapSurplus >= 0) {
      return `Keep the ${money(state.protectedBuffer)} buffer protected and pay only items due before ${formatDate(coverDate)}.`;
    }

    const gap = Math.abs(gapSurplus);
    const largest = outflows.slice().sort((a, b) => Math.abs(b.amount) - Math.abs(a.amount))[0];
    if (expectedIncome === 0) {
      return `Find or schedule at least ${money(gap)} before paying nonessential items.`;
    }
    if (largest) {
      return `Protect the buffer, then solve a ${money(gap)} gap by moving or reducing ${largest.name}.`;
    }
    if (availableCash === 0) {
      return "Add cash or shorten the cover-through date before committing to payments.";
    }
    return `Shorten the target date or add ${money(gap)} before the next must-pay item.`;
  }

  function createSummaryText(summary) {
    return [
      "Andrew Financial Runway Tester",
      "Fake demo data only",
      "",
      `Cover-through date: ${formatDate(summary.coverDate)}`,
      `Cash on hand: ${money(state.cashOnHand)}`,
      `Protected buffer: ${money(state.protectedBuffer)}`,
      `Cash available: ${money(summary.availableCash)}`,
      `Expected income: ${money(summary.expectedIncome)}`,
      `Must-pay bills and card minimums: ${money(summary.mustPay)}`,
      `Projected gap/surplus: ${money(summary.gapSurplus)}`,
      `Days covered: ${summary.daysCovered}`,
      `Runway status: ${summary.status}`,
      `Next safest move: ${summary.nextMove}`
    ].join("\n");
  }

  function saveAndRender() {
    localStorage.setItem(storageKey, JSON.stringify(state));
    renderAll();
  }

  function saveAndRefresh() {
    localStorage.setItem(storageKey, JSON.stringify(state));
    renderDashboard();
    renderCalendar();
    renderScenario(false);
    renderFeedbackReport();
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(storageKey);
      if (!raw) return cloneDemoState();
      return normalizeState(JSON.parse(raw));
    } catch (error) {
      return cloneDemoState();
    }
  }

  function normalizeState(candidate) {
    return {
      ...cloneDemoState(),
      ...candidate,
      bills: Array.isArray(candidate.bills) ? candidate.bills : cloneDemoState().bills,
      income: Array.isArray(candidate.income) ? candidate.income : cloneDemoState().income,
      cards: Array.isArray(candidate.cards) ? candidate.cards : cloneDemoState().cards,
      moves: Array.isArray(candidate.moves) ? candidate.moves : cloneDemoState().moves
    };
  }

  function cloneDemoState() {
    return JSON.parse(JSON.stringify(demoState));
  }

  async function copyText(text, successMessage) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
      } else {
        const helper = document.createElement("textarea");
        helper.value = text;
        helper.setAttribute("readonly", "");
        helper.style.position = "fixed";
        helper.style.left = "-9999px";
        document.body.appendChild(helper);
        helper.select();
        document.execCommand("copy");
        helper.remove();
      }
      showToast(successMessage);
    } catch (error) {
      showToast("Copy failed. The report text is selectable on the page.");
    }
  }

  function showToast(message) {
    toast.textContent = message;
    toast.classList.add("show");
    window.clearTimeout(showToast.timer);
    showToast.timer = window.setTimeout(() => toast.classList.remove("show"), 2400);
  }

  function byId(id) {
    return document.getElementById(id);
  }

  function uid() {
    return Math.random().toString(36).slice(2, 10);
  }

  function cleanMoney(value) {
    const number = Number(value);
    return Number.isFinite(number) ? Math.max(0, Math.round(number * 100) / 100) : 0;
  }

  function clampDay(value) {
    const number = Math.round(Number(value));
    if (!Number.isFinite(number)) return 1;
    return Math.min(31, Math.max(1, number));
  }

  function sum(values) {
    return values.reduce((total, value) => total + Number(value || 0), 0);
  }

  function money(value) {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0
    }).format(value || 0);
  }

  function parseDate(value) {
    const [year, month, day] = String(value || toInputDate(today)).split("-").map(Number);
    return startOfDay(new Date(year, month - 1, day));
  }

  function toInputDate(date) {
    return [
      date.getFullYear(),
      String(date.getMonth() + 1).padStart(2, "0"),
      String(date.getDate()).padStart(2, "0")
    ].join("-");
  }

  function formatDate(date) {
    return new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric"
    }).format(date);
  }

  function startOfDay(date) {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate());
  }

  function addDays(date, days) {
    const copy = new Date(date);
    copy.setDate(copy.getDate() + days);
    return startOfDay(copy);
  }

  function addMonths(date, months) {
    const target = new Date(date.getFullYear(), date.getMonth() + months, 1);
    return new Date(target.getFullYear(), target.getMonth(), Math.min(date.getDate(), daysInMonth(target)));
  }

  function daysInMonth(date) {
    return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  }

  function daysBetween(start, end) {
    const ms = startOfDay(end) - startOfDay(start);
    return Math.max(0, Math.round(ms / 86400000));
  }

  function sentenceCase(value) {
    return String(value).replace("-", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
  }

  function escapeHtml(value) {
    return String(value)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }
}());
