document.addEventListener("DOMContentLoaded", async () => {
  // 核心資料庫
  const dataFiles = ["ch1_data.json", "ch2_data.json", "ch3_data.json", "ch4_data.json"];
  let allQuestions = [];
  
  // 載入資料
  for (const file of dataFiles) {
    try {
      const resp = await fetch(file);
      if (resp.ok) {
        const json = await resp.json();
        allQuestions = allQuestions.concat(json);
      }
    } catch (e) {
      console.warn(`Failed to load ${file}:`, e);
    }
  }

  const container = document.getElementById("questions-container");
  const chapterTabs = document.getElementById("chapter-tabs");
  const progressText = document.getElementById("progress-text");
  const progressBar = document.getElementById("progress-bar");

  // 從 LocalStorage 還原進度
  const savedProgress = JSON.parse(localStorage.getItem("linalgProgress")) || {};

  // 整理出所有章節
  const chapters = [...new Set(allQuestions.map(q => q.chapter))].sort();
  let currentChapter = chapters[0];

  function updateProgress() {
    const total = allQuestions.length;
    let completed = 0;
    allQuestions.forEach(q => {
      if (savedProgress[q.id]) completed++;
    });
    progressText.innerText = `${completed} / ${total}`;
    progressBar.style.width = `${(completed / total) * 100}%`;
  }

  function saveProgress(id, isDone) {
    savedProgress[id] = isDone;
    localStorage.setItem("linalgProgress", JSON.stringify(savedProgress));
    updateProgress();
  }

  function renderTabs() {
    chapterTabs.innerHTML = "";
    chapters.forEach(ch => {
      const btn = document.createElement("button");
      btn.innerText = `Ch ${ch}`;
      btn.className = `tab-btn ${ch === currentChapter ? 'active' : ''}`;
      btn.onclick = () => {
        currentChapter = ch;
        renderTabs();
        renderQuestions();
      };
      chapterTabs.appendChild(btn);
    });
  }

  function renderQuestions() {
    container.innerHTML = "";
    const filtered = allQuestions.filter(q => q.chapter === currentChapter);
    
    filtered.forEach(q => {
      const card = document.createElement("div");
      card.className = "card";
      
      const isDone = savedProgress[q.id] || false;
      const warningBadge = q.sympy_error ? `<span class="badge warning">⚠️ 待確認</span>` : '';
      
      const pdfSourceMap = {
        "1": { file: "part1_Ch1-2.pdf", page: "p50-52" },
        "2": { file: "part1_Ch1-2.pdf", page: "p119-122" },
        "3": { file: "part2_Ch3-5.pdf", page: "p35-37" },
        "4.1": { file: "part2_Ch3-5.pdf", page: "p45-51" },
        "4.2": { file: "part2_Ch3-5.pdf", page: "p57-58" }
      };
      
      const sourceInfo = pdfSourceMap[q.chapter] || { file: "未知", page: "-" };
      const localHint = `<div class="source-hint">📱 手機本地參考：Download\\LinAl\\${sourceInfo.file} 第 ${sourceInfo.page} 頁</div>`;
      
      card.innerHTML = `
        <div class="card-header">
          <div>
            <span class="card-title">${q.title}</span>
            ${warningBadge}
          </div>
          <label class="checkbox-container" onclick="event.stopPropagation()">
            <input type="checkbox" id="chk-${q.id}" ${isDone ? "checked" : ""}>
            <span class="checkmark"></span> 已背誦
          </label>
        </div>
        <div class="card-body">
          ${localHint}
          <div class="question-text">${q.question}</div>
          <div class="sop-container hidden" id="sop-${q.id}">
            <hr>
            <h4>解答與背誦 SOP</h4>
            <div class="sop-text">${q.sop}</div>
          </div>
          <div class="expand-btn" id="btn-${q.id}">👇 點擊展開詳解</div>
        </div>
      `;
      
      container.appendChild(card);

      // 事件綁定
      const expandBtn = card.querySelector(`#btn-${q.id}`);
      const sopContainer = card.querySelector(`#sop-${q.id}`);
      const checkbox = card.querySelector(`#chk-${q.id}`);

      card.addEventListener("click", () => {
        const isHidden = sopContainer.classList.contains("hidden");
        if (isHidden) {
          sopContainer.classList.remove("hidden");
          expandBtn.innerText = "👆 點擊收起詳解";
        } else {
          sopContainer.classList.add("hidden");
          expandBtn.innerText = "👇 點擊展開詳解";
        }
      });

      checkbox.addEventListener("change", (e) => {
        saveProgress(q.id, e.target.checked);
      });
    });

    // 通知 MathJax 重新渲染 LaTeX
    if (window.MathJax) {
      MathJax.typesetPromise();
    }
  }

  renderTabs();
  renderQuestions();
  updateProgress();
});
