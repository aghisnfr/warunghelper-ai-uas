const WEBHOOK_URL = "https://n8n-7cfa5ciwspnm.eu1.sumopod.my.id/webhook/warung-helper";
    const STORAGE_KEY = "warunghelper_sessions_v1";

    const chatMessages = document.getElementById("chatMessages");
    const chatForm = document.getElementById("chatForm");
    const messageInput = document.getElementById("messageInput");
    const sendBtn = document.getElementById("sendBtn");
    const newSessionBtn = document.getElementById("newSessionBtn");
    const toggleSelectBtn = document.getElementById("toggleSelectBtn");
    const clearAllHistoryBtn = document.getElementById("clearAllHistoryBtn");
    const bulkBar = document.getElementById("bulkBar");
    const selectedCountLabel = document.getElementById("selectedCountLabel");
    const selectAllBtn = document.getElementById("selectAllBtn");
    const deleteSelectedBtn = document.getElementById("deleteSelectedBtn");
    const activeSessionLabel = document.getElementById("activeSessionLabel");
    const txCountLabel = document.getElementById("txCountLabel");
    const historyList = document.getElementById("historyList");

    const historyModal = document.getElementById("historyModal");
    const modalTitle = document.getElementById("modalTitle");
    const modalBody = document.getElementById("modalBody");
    const closeModalBtn = document.getElementById("closeModalBtn");
    const continueFromModalBtn = document.getElementById("continueFromModalBtn");

    function createEmptySession() {
      const id = "warung-session-" + Date.now();
      return {
        sessionId: id,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        messages: [
          {
            sender: "bot",
            text: 'Halo! Silakan kirim catatan penjualan hari ini (contoh: `Laku keripik 5 pcs harga 10rb, es teh 10 plastik harga 30rb`).',
            isHtml: true
          }
        ],
        transactions: []
      };
    }

    function loadSavedSessions() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        const parsed = raw ? JSON.parse(raw) : [];
        return Array.isArray(parsed) ? parsed : [];
      } catch {
        return [];
      }
    }

    function saveSessionsToStorage(list) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
      } catch {
        // Abaikan jika storage penuh
      }
    }

    let savedSessions = loadSavedSessions();
    let currentSession = createEmptySession();
    let inspectedSessionId = null;
    let isSelectionMode = false;
    let selectedIds = new Set();

    function syncSelectionState() {
      const validIds = new Set(savedSessions.map((s) => s.sessionId));
      selectedIds.forEach((id) => {
        if (!validIds.has(id)) selectedIds.delete(id);
      });

      if (!savedSessions.length && isSelectionMode) {
        isSelectionMode = false;
      }

      toggleSelectBtn.classList.toggle("active-mode", isSelectionMode);
      toggleSelectBtn.textContent = isSelectionMode ? "Batal Pilih" : "Pilih";
      bulkBar.classList.toggle("show", isSelectionMode && savedSessions.length > 0);

      const count = selectedIds.size;
      selectedCountLabel.textContent = `${count} dipilih`;
      deleteSelectedBtn.disabled = count === 0;
      deleteSelectedBtn.textContent = count > 0 ? `Hapus (${count})` : "Hapus Terpilih";

      const allSelected =
        savedSessions.length > 0 && savedSessions.every((s) => selectedIds.has(s.sessionId));
      selectAllBtn.textContent = allSelected ? "Batal Semua" : "Pilih Semua";
    }

    function deleteSessionsByIds(idsToDelete) {
      const targetSet = new Set(idsToDelete);
      if (!targetSet.size) return;

      savedSessions = savedSessions.filter((s) => !targetSet.has(s.sessionId));
      targetSet.forEach((id) => selectedIds.delete(id));
      saveSessionsToStorage(savedSessions);

      if (targetSet.has(currentSession.sessionId)) {
        currentSession = createEmptySession();
        renderCurrentSessionChat();
      }

      if (inspectedSessionId && targetSet.has(inspectedSessionId)) {
        inspectedSessionId = null;
        historyModal.classList.remove("show");
      }

      renderHistorySidebar();
    }

    function escapeHtml(str) {
      return String(str)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");
    }

    function formatInline(str) {
      return escapeHtml(str)
        .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
        .replace(/`([^`]+)`/g, "<code>$1</code>");
    }

    function formatBotMarkdown(rawText) {
      const cleanedRaw = String(rawText || "")
        .replace(/^```(?:markdown|md|text)?\s*/i, "")
        .replace(/\s*```$/i, "")
        .replace(/\r\n/g, "\n");

      const lines = cleanedRaw.split("\n");
      let html = "";
      let tableRows = [];

      const flushTable = () => {
        if (tableRows.length === 0) return;

        const splitCells = (row) =>
          row
            .trim()
            .replace(/^\|/, "")
            .replace(/\|$/, "")
            .split("|")
            .map((cell) => formatInline(cell.trim()));

        const headers = splitCells(tableRows[0]);
        const startBodyIdx =
          tableRows.length > 1 && /^\|?[\s:-]+\|/.test(tableRows[1].trim())
            ? 2
            : 1;

        html += '<div class="table-wrap"><table><thead><tr>';
        for (const h of headers) {
          html += `<th>${h}</th>`;
        }
        html += "</tr></thead><tbody>";

        for (let i = startBodyIdx; i < tableRows.length; i++) {
          const cells = splitCells(tableRows[i]);
          html += "<tr>";
          for (const c of cells) {
            html += `<td>${c}</td>`;
          }
          html += "</tr>";
        }

        html += "</tbody></table></div>";
        tableRows = [];
      };

      for (const line of lines) {
        const trimmed = line.trim();
        if (trimmed.startsWith("|") && trimmed.endsWith("|")) {
          tableRows.push(trimmed);
        } else {
          flushTable();
          if (!trimmed) {
            html += '<div style="height: 6px;"></div>';
          } else {
            html += `<p>${formatInline(trimmed)}</p>`;
          }
        }
      }

      flushTable();
      return html || "<p>-</p>";
    }

    function renderBubbleElement(sender, text, isHtml = false) {
      const row = document.createElement("div");
      row.className = `msg-row ${sender}`;

      const bubble = document.createElement("div");
      bubble.className = "bubble";

      if (sender === "bot" && isHtml) {
        bubble.innerHTML = formatBotMarkdown(text);
      } else {
        bubble.textContent = text;
      }

      row.appendChild(bubble);
      return { row, bubble };
    }

    function renderCurrentSessionChat() {
      chatMessages.innerHTML = "";
      for (const item of currentSession.messages) {
        const { row } = renderBubbleElement(item.sender, item.text, item.isHtml);
        chatMessages.appendChild(row);
      }
      activeSessionLabel.textContent = currentSession.sessionId;
      const count = currentSession.transactions.length;
      txCountLabel.textContent = `${count} input transaksi`;
      chatMessages.scrollTop = chatMessages.scrollHeight;
    }

    function upsertCurrentSessionToHistory() {
      if (!currentSession.transactions || currentSession.transactions.length === 0) {
        return;
      }
      currentSession.updatedAt = new Date().toISOString();
      const idx = savedSessions.findIndex((s) => s.sessionId === currentSession.sessionId);
      const snapshot = JSON.parse(JSON.stringify(currentSession));

      if (idx >= 0) {
        savedSessions[idx] = snapshot;
      } else {
        savedSessions.unshift(snapshot);
      }
      saveSessionsToStorage(savedSessions);
      renderHistorySidebar();
    }

    function formatShortTime(isoStr) {
      try {
        const d = new Date(isoStr);
        return d.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
      } catch {
        return "";
      }
    }

    function renderHistorySidebar() {
      syncSelectionState();
      historyList.innerHTML = "";

      if (!savedSessions.length) {
        historyList.innerHTML =
          '<div class="history-empty">Belum ada riwayat transaksi tersimpan.<br>Klik <strong>Sesi Baru</strong> setelah mencatat transaksi.</div>';
        return;
      }

      savedSessions.forEach((sess, index) => {
        const card = document.createElement("div");
        const isCurrent = sess.sessionId === currentSession.sessionId;
        const isChecked = selectedIds.has(sess.sessionId);
        card.className = `history-card ${isCurrent ? "active" : ""} ${isChecked ? "selected" : ""}`;

        const txList = sess.transactions || [];
        const previewText = txList.length
          ? txList.map((t) => `• ${t.input}`).join(" | ")
          : "Sesi kosong";

        const checkboxHtml = isSelectionMode
          ? `<label class="history-select-label">
               <input type="checkbox" class="history-checkbox" data-select-id="${escapeHtml(sess.sessionId)}" ${isChecked ? "checked" : ""} />
               <span>Pilih</span>
             </label>`
          : `<span>Sesi #${savedSessions.length - index}</span>`;

        card.innerHTML = `
          <div class="history-top">
            ${checkboxHtml}
            <span>${formatShortTime(sess.updatedAt)} · ${txList.length} tx</span>
          </div>
          <div class="history-title">${escapeHtml(sess.sessionId)}</div>
          <div class="history-preview">${escapeHtml(previewText)}</div>
          <div class="history-actions">
            <button type="button" class="btn-mini" data-action="view" data-id="${escapeHtml(sess.sessionId)}">Lihat</button>
            <button type="button" class="btn-mini primary" data-action="resume" data-id="${escapeHtml(sess.sessionId)}">Lanjut</button>
            <button type="button" class="btn-mini danger" data-action="delete" data-id="${escapeHtml(sess.sessionId)}">Hapus</button>
          </div>
        `;
        historyList.appendChild(card);
      });
    }

    function openHistoryModal(sessionId) {
      const target =
        savedSessions.find((s) => s.sessionId === sessionId) ||
        (currentSession.sessionId === sessionId ? currentSession : null);
      if (!target) return;

      inspectedSessionId = target.sessionId;
      modalTitle.textContent = `Riwayat — ${target.sessionId}`;
      modalBody.innerHTML = "";

      if (!target.transactions || !target.transactions.length) {
        modalBody.innerHTML = "<p>Belum ada catatan transaksi pada sesi ini.</p>";
      } else {
        target.transactions.forEach((tx, i) => {
          const block = document.createElement("div");
          block.style.background = "#ffffff";
          block.style.border = "1px solid #cfe6f7";
          block.style.borderRadius = "13px";
          block.style.padding = "12px";

          const timeStr = tx.time ? ` (${formatShortTime(tx.time)})` : "";
          block.innerHTML = `
            <p style="font-size:12px;color:#4b6e8c;margin-bottom:4px;"><strong>Transaksi ${i + 1}${timeStr}</strong></p>
            <p style="font-size:13.5px;color:#083f6d;margin-bottom:8px;"><strong>Input:</strong> ${escapeHtml(tx.input)}</p>
            <div class="msg-row bot" style="max-width:100%;">
              <div class="bubble" style="width:100%;">${formatBotMarkdown(tx.output)}</div>
            </div>
          `;
          modalBody.appendChild(block);
        });
      }

      historyModal.classList.add("show");
    }

    function continueSessionById(sessionId) {
      const target = savedSessions.find((s) => s.sessionId === sessionId);
      if (!target) return;

      upsertCurrentSessionToHistory();

      currentSession = JSON.parse(JSON.stringify(target));
      renderCurrentSessionChat();
      renderHistorySidebar();
      historyModal.classList.remove("show");
      messageInput.focus();
    }

    newSessionBtn.addEventListener("click", () => {
      upsertCurrentSessionToHistory();
      currentSession = createEmptySession();
      renderCurrentSessionChat();
      renderHistorySidebar();
      messageInput.focus();
    });

    toggleSelectBtn.addEventListener("click", () => {
      if (!savedSessions.length) return;
      isSelectionMode = !isSelectionMode;
      if (!isSelectionMode) {
        selectedIds.clear();
      }
      renderHistorySidebar();
    });

    selectAllBtn.addEventListener("click", () => {
      const allSelected =
        savedSessions.length > 0 && savedSessions.every((s) => selectedIds.has(s.sessionId));
      if (allSelected) {
        selectedIds.clear();
      } else {
        savedSessions.forEach((s) => selectedIds.add(s.sessionId));
      }
      renderHistorySidebar();
    });

    deleteSelectedBtn.addEventListener("click", () => {
      if (!selectedIds.size) return;
      deleteSessionsByIds(Array.from(selectedIds));
    });

    clearAllHistoryBtn.addEventListener("click", () => {
      if (!savedSessions.length) return;
      savedSessions = [];
      selectedIds.clear();
      isSelectionMode = false;
      saveSessionsToStorage(savedSessions);
      renderHistorySidebar();
    });

    historyList.addEventListener("change", (e) => {
      const cb = e.target.closest("input[type='checkbox'][data-select-id]");
      if (!cb) return;
      const id = cb.getAttribute("data-select-id");
      if (cb.checked) {
        selectedIds.add(id);
      } else {
        selectedIds.delete(id);
      }
      renderHistorySidebar();
    });

    historyList.addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-action]");
      if (!btn) return;
      const action = btn.getAttribute("data-action");
      const id = btn.getAttribute("data-id");
      if (action === "view") {
        openHistoryModal(id);
      } else if (action === "resume") {
        continueSessionById(id);
      } else if (action === "delete") {
        deleteSessionsByIds([id]);
      }
    });

    closeModalBtn.addEventListener("click", () => {
      historyModal.classList.remove("show");
    });

    historyModal.addEventListener("click", (e) => {
      if (e.target === historyModal) {
        historyModal.classList.remove("show");
      }
    });

    continueFromModalBtn.addEventListener("click", () => {
      if (inspectedSessionId) {
        continueSessionById(inspectedSessionId);
      }
    });

    chatForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const message = messageInput.value.trim();
      if (!message) return;

      currentSession.messages.push({
        sender: "user",
        text: message,
        isHtml: false
      });

      const { row: userRow } = renderBubbleElement("user", message, false);
      chatMessages.appendChild(userRow);

      messageInput.value = "";
      messageInput.disabled = true;
      sendBtn.disabled = true;

      const { row: loadingRow, bubble: loadingBubble } = renderBubbleElement(
        "bot",
        "Sedang memproses rekap...",
        true
      );
      chatMessages.appendChild(loadingRow);
      chatMessages.scrollTop = chatMessages.scrollHeight;

      try {
        const res = await fetch(WEBHOOK_URL, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            message,
            sessionId: currentSession.sessionId
          })
        });

        const rawBody = await res.text();
        let replyText = rawBody;

        try {
          const parsed = JSON.parse(rawBody);
          if (typeof parsed === "string") {
            replyText = parsed;
          } else if (parsed && typeof parsed === "object") {
            replyText =
              parsed.output ??
              parsed.text ??
              parsed.response ??
              parsed.message ??
              JSON.stringify(parsed, null, 2);
          }
        } catch {
          // Biarkan rawBody apa adanya jika respons berupa plain text
        }

        if (!res.ok) {
          replyText = `**Error (${res.status}):** ${replyText || "Terjadi kesalahan di server n8n."}`;
        }

        loadingBubble.innerHTML = formatBotMarkdown(replyText);

        currentSession.messages.push({
          sender: "bot",
          text: replyText,
          isHtml: true
        });

        if (res.ok) {
          currentSession.transactions.push({
            input: message,
            output: replyText,
            time: new Date().toISOString()
          });
          upsertCurrentSessionToHistory();
        }

        txCountLabel.textContent = `${currentSession.transactions.length} input transaksi`;
      } catch (err) {
        const errMsg =
          "**Gagal terhubung ke server n8n.** Pastikan workflow sudah di-Publish, URL webhook benar, dan CORS aktif.";
        loadingBubble.innerHTML = formatBotMarkdown(errMsg);
        currentSession.messages.push({
          sender: "bot",
          text: errMsg,
          isHtml: true
        });
      } finally {
        messageInput.disabled = false;
        sendBtn.disabled = false;
        messageInput.focus();
        chatMessages.scrollTop = chatMessages.scrollHeight;
      }
    });

    renderCurrentSessionChat();
    renderHistorySidebar();