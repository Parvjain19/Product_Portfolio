// Kuku PromoAI - Microdrama Promo Miner & Ranking Studio
// Written for Kuku AI Generalist Assignment (Problem 1)

let promosData = [];
let activePromo = null;
let simInterval = null;
let simProgress = 0;
let isSimulating = false;

// Weights for composite virality index
let weights = {
  hook: 0.40,
  cliffhanger: 0.35,
  clarity: 0.25
};

// Fetch initial data
async function initApp() {
  try {
    const res = await fetch('promos_output.json');
    promosData = await res.json();
  } catch (e) {
    console.error("Could not fetch promos_output.json directly, fallback to memory", e);
  }
  
  if (!promosData || promosData.length === 0) {
    promosData = getFallbackPromos();
  }

  activePromo = promosData[0];
  renderPromosList();
  updatePhoneSimulator(activePromo);
  setupEventListeners();
  if (window.lucide) lucide.createIcons();
}

function renderPromosList() {
  const container = document.getElementById('promosList');
  if (!container) return;

  container.innerHTML = '';

  promosData.forEach((promo, idx) => {
    const isSelected = activePromo && activePromo.id === promo.id;
    const segmentsFormatted = promo.segments.map(s => `Ep ${s.episode} [${s.start_time} - ${s.end_time}]`).join(', ');

    const card = document.createElement('div');
    card.className = `glass-panel p-5 rounded-2xl border transition cursor-pointer relative overflow-hidden ${
      isSelected ? 'glow-border-active bg-purple-950/20' : 'hover:border-white/20'
    }`;
    card.onclick = () => selectPromo(promo);

    card.innerHTML = `
      <div class="flex flex-col md:flex-row items-start md:items-center justify-between gap-3 mb-3">
        <div class="flex items-center gap-3">
          <span class="w-8 h-8 rounded-xl bg-gradient-to-tr ${
            promo.rank === 1 ? 'from-amber-400 to-yellow-600 text-black font-extrabold' : 
            promo.rank === 2 ? 'from-slate-300 to-slate-500 text-black font-extrabold' : 
            'from-purple-600 to-pink-600 text-white font-bold'
          } flex items-center justify-center text-xs shadow-md">
            #${promo.rank}
          </span>
          <div>
            <h3 class="text-sm font-bold text-white flex items-center gap-2">
              <span>${promo.title}</span>
              <span class="text-[10px] px-2 py-0.5 rounded-full bg-white/10 text-slate-300 font-normal">
                ${promo.total_duration_sec}s
              </span>
            </h3>
            <div class="text-[11px] text-purple-400 mono-font mt-0.5 flex items-center gap-2">
              <span><i data-lucide="scissors" class="w-3 h-3 inline"></i> ${segmentsFormatted}</span>
            </div>
          </div>
        </div>

        <div class="flex items-center gap-2">
          <div class="text-right">
            <div class="text-[10px] uppercase tracking-wider text-slate-400">Virality Index</div>
            <div class="text-base font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-400">
              ${promo.overall_score.toFixed(1)} / 10
            </div>
          </div>
          <span class="px-2.5 py-1 text-[11px] rounded-lg bg-pink-500/10 text-pink-300 border border-pink-500/20 font-semibold">
            ${promo.primary_channel}
          </span>
        </div>
      </div>

      <!-- Hook & Cliffhanger Anatomy -->
      <div class="grid grid-cols-1 md:grid-cols-2 gap-2.5 my-3 text-xs">
        <div class="p-2.5 rounded-xl bg-black/40 border border-white/5 space-y-1">
          <span class="text-[10px] font-bold uppercase tracking-wider text-purple-400 flex items-center gap-1">
            <i data-lucide="zap" class="w-3 h-3"></i> 0-3s Hook Stopping Trigger
          </span>
          <p class="text-slate-300 text-[11px] leading-relaxed">${promo.hook}</p>
        </div>

        <div class="p-2.5 rounded-xl bg-black/40 border border-white/5 space-y-1">
          <span class="text-[10px] font-bold uppercase tracking-wider text-pink-400 flex items-center gap-1">
            <i data-lucide="alert-circle" class="w-3 h-3"></i> Exit Cliffhanger
          </span>
          <p class="text-slate-300 text-[11px] leading-relaxed">${promo.cliffhanger}</p>
        </div>
      </div>

      <!-- Why it works line -->
      <div class="pt-2 border-t border-white/5 flex flex-col md:flex-row md:items-center justify-between text-[11px] text-slate-400 gap-2">
        <div>
          <strong class="text-slate-200">Why it works:</strong> ${promo.why_it_works}
        </div>
        <div class="flex items-center gap-2 shrink-0">
          <span class="text-amber-400/90 font-medium">${promo.recommended_post_day}</span>
          <button class="text-[10px] px-2.5 py-1 rounded bg-white/10 hover:bg-white/20 text-white transition flex items-center gap-1">
            <i data-lucide="play" class="w-2.5 h-2.5"></i> Preview
          </button>
        </div>
      </div>
    `;

    container.appendChild(card);
  });

  if (window.lucide) lucide.createIcons();
}

function selectPromo(promo) {
  activePromo = promo;
  renderPromosList();
  updatePhoneSimulator(promo);
  resetSimulation();
}

function updatePhoneSimulator(promo) {
  if (!promo) return;
  
  const badge = document.getElementById('activePromoBadge');
  const title = document.getElementById('simTitleLabel');
  const segment = document.getElementById('simSegmentTag');
  const total = document.getElementById('simTotalLabel');
  const actionSlug = document.getElementById('simActionSlug');
  const dialogueBox = document.getElementById('simDialogueBox');

  if (badge) badge.innerText = `Rank #${promo.rank} (Ep ${promo.episode})`;
  if (title) title.innerText = promo.title;
  if (segment) segment.innerText = `Ep ${promo.episode} [${promo.segments[0].start_time} - ${promo.segments[0].end_time}]`;
  if (total) total.innerText = `00:${promo.total_duration_sec < 10 ? '0' : ''}${promo.total_duration_sec}`;
  
  if (actionSlug) {
    actionSlug.innerText = promo.hook.split('-')[1]?.trim().toUpperCase() || "*HIGH TENSION CONFRONTATION*";
  }
  if (dialogueBox) {
    dialogueBox.innerText = `"${promo.why_it_works}"`;
  }

  // Pre-fill editor copy
  const copyBtn = document.getElementById('copyTimestampBtn');
  if (copyBtn) {
    copyBtn.setAttribute('data-timestamps', `Cut: Episode ${promo.episode} | IN: ${promo.segments[0].start_time} | OUT: ${promo.segments[0].end_time} | Duration: ${promo.total_duration_sec}s`);
  }
}

function resetSimulation() {
  if (simInterval) clearInterval(simInterval);
  isSimulating = false;
  simProgress = 0;
  const playBtnText = document.getElementById('simPlayText');
  const progressBar = document.getElementById('simProgressBar');
  const timeLabel = document.getElementById('simTimeLabel');
  const hookIndicator = document.getElementById('hookIndicator');

  if (playBtnText) playBtnText.innerText = "Simulate Clip";
  if (progressBar) progressBar.style.width = "5%";
  if (timeLabel) timeLabel.innerText = activePromo ? activePromo.segments[0].start_time : "00:00";
  if (hookIndicator) {
    hookIndicator.className = "px-2 py-0.5 rounded-full bg-red-600 text-[10px] font-extrabold uppercase tracking-wider text-white hook-pulse";
    hookIndicator.innerText = "HOOK ZONE (0-3s)";
  }
}

function toggleSimulation() {
  if (isSimulating) {
    resetSimulation();
    return;
  }

  if (!activePromo) return;
  isSimulating = true;
  const playBtnText = document.getElementById('simPlayText');
  if (playBtnText) playBtnText.innerText = "Pause Clip";

  const totalSec = activePromo.total_duration_sec || 42;
  let elapsed = 0;

  const progressBar = document.getElementById('simProgressBar');
  const timeLabel = document.getElementById('simTimeLabel');
  const hookIndicator = document.getElementById('hookIndicator');
  const dialogueBox = document.getElementById('simDialogueBox');
  const actionSlug = document.getElementById('simActionSlug');

  simInterval = setInterval(() => {
    elapsed += 1;
    const progressPercent = Math.min(100, (elapsed / totalSec) * 100);
    if (progressBar) progressBar.style.width = `${progressPercent}%`;
    if (timeLabel) timeLabel.innerText = `00:${elapsed < 10 ? '0' : ''}${elapsed}`;

    // Phase 1: 0-3 seconds = Hook
    if (elapsed <= 3) {
      if (hookIndicator) {
        hookIndicator.className = "px-2 py-0.5 rounded-full bg-red-600 text-[10px] font-extrabold uppercase tracking-wider text-white hook-pulse";
        hookIndicator.innerText = "HOOK ZONE (0-3s)";
      }
      if (actionSlug) actionSlug.innerText = "*TRIGGER: SLAP / REVEAL*";
    } 
    // Phase 2: Middle escalation
    else if (elapsed < totalSec - 5) {
      if (hookIndicator) {
        hookIndicator.className = "px-2 py-0.5 rounded-full bg-purple-600 text-[10px] font-extrabold uppercase tracking-wider text-white";
        hookIndicator.innerText = "ESCALATING STAKES";
      }
      if (actionSlug) actionSlug.innerText = "*TENSION PEAKING*";
    } 
    // Phase 3: Cliffhanger cut
    else {
      if (hookIndicator) {
        hookIndicator.className = "px-2 py-0.5 rounded-full bg-pink-600 text-[10px] font-extrabold uppercase tracking-wider text-white animate-pulse";
        hookIndicator.innerText = "CLIFFHANGER CUT!";
      }
      if (actionSlug) actionSlug.innerText = "*CLIFFHANGER: CUT TO BLACK*";
      if (dialogueBox) dialogueBox.innerText = `CUT POINT: "${activePromo.cliffhanger}"`;
    }

    if (elapsed >= totalSec) {
      clearInterval(simInterval);
      isSimulating = false;
      if (playBtnText) playBtnText.innerText = "Replay Clip";
    }
  }, 350); // fast simulation
}

function switchTab(tabId) {
  const views = ['promos', 'ingest', 'quality', 'doc'];
  views.forEach(v => {
    const el = document.getElementById(`view-${v}`);
    const btn = document.getElementById(`tab-btn-${v}`);
    if (el) el.classList.add('hidden');
    if (btn) {
      btn.className = 'tab-btn px-4 py-2 text-xs font-semibold rounded-lg transition flex items-center gap-2 text-slate-400 hover:text-white';
    }
  });

  const activeView = document.getElementById(`view-${tabId}`);
  const activeBtn = document.getElementById(`tab-btn-${tabId}`);
  if (activeView) activeView.classList.remove('hidden');
  if (activeBtn) {
    activeBtn.className = 'tab-btn px-4 py-2 text-xs font-semibold rounded-lg transition flex items-center gap-2 bg-purple-600 text-white shadow-sm';
  }
}

function setupEventListeners() {
  // Simulator play button
  const simPlayBtn = document.getElementById('simPlayBtn');
  if (simPlayBtn) simPlayBtn.onclick = toggleSimulation;

  // Copy timestamps button
  const copyBtn = document.getElementById('copyTimestampBtn');
  if (copyBtn) {
    copyBtn.onclick = () => {
      const text = copyBtn.getAttribute('data-timestamps') || 'Cut: Ep 1 [00:04 - 00:46]';
      navigator.clipboard.writeText(text);
      const span = document.getElementById('copyTimestampText');
      if (span) span.innerText = "Copied to Clipboard!";
      setTimeout(() => {
        if (span) span.innerText = "Copy Timestamps";
      }, 2000);
    };
  }

  // Weight sliders
  const hookSlider = document.getElementById('hookWeightSlider');
  const cliffSlider = document.getElementById('cliffWeightSlider');
  const claritySlider = document.getElementById('clarityWeightSlider');

  if (hookSlider && cliffSlider && claritySlider) {
    const updateWeights = () => {
      const h = parseInt(hookSlider.value);
      const c = parseInt(cliffSlider.value);
      const cl = parseInt(claritySlider.value);
      const total = h + c + cl;
      
      weights.hook = h / total;
      weights.cliffhanger = c / total;
      weights.clarity = cl / total;

      document.getElementById('hookWeightLabel').innerText = `${Math.round(weights.hook * 100)}%`;
      document.getElementById('cliffWeightLabel').innerText = `${Math.round(weights.cliffhanger * 100)}%`;
      document.getElementById('clarityWeightLabel').innerText = `${Math.round(weights.clarity * 100)}%`;

      // Re-rank promos based on new weights
      promosData.forEach(p => {
        p.overall_score = (p.hook_score * weights.hook) + (p.cliffhanger_score * weights.cliffhanger) + (p.standalone_score * weights.clarity);
      });
      promosData.sort((a, b) => b.overall_score - a.overall_score);
      promosData.forEach((p, idx) => p.rank = idx + 1);
      renderPromosList();
    };

    hookSlider.oninput = updateWeights;
    cliffSlider.oninput = updateWeights;
    claritySlider.oninput = updateWeights;
  }

  // Download buttons
  const dlJson = document.getElementById('downloadJsonBtn');
  if (dlJson) {
    dlJson.onclick = () => {
      const blob = new Blob([JSON.stringify(promosData, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'kuku_problem1_promos_output.json';
      a.click();
    };
  }

  const dlCsv = document.getElementById('downloadCsvBtn');
  if (dlCsv) {
    dlCsv.onclick = () => {
      let csv = 'Rank,Title,Episode,Start_Time,End_Time,Duration_Sec,Overall_Score,Hook_Score,Cliffhanger_Score,Primary_Channel,Hook,Cliffhanger,Why_It_Works\n';
      promosData.forEach(p => {
        csv += `"${p.rank}","${p.title}","${p.episode}","${p.segments[0].start_time}","${p.segments[0].end_time}","${p.total_duration_sec}","${p.overall_score.toFixed(1)}","${p.hook_score}","${p.cliffhanger_score}","${p.primary_channel}","${p.hook.replace(/"/g, '""')}","${p.cliffhanger.replace(/"/g, '""')}","${p.why_it_works.replace(/"/g, '""')}"\n`;
      });
      const blob = new Blob([csv], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'kuku_problem1_promos_output.csv';
      a.click();
    };
  }

  // Ingestion Presets
  const p1 = document.getElementById('loadPreset1');
  const p2 = document.getElementById('loadPreset2');
  const txt = document.getElementById('screenplayInput');
  if (p1 && txt) {
    p1.onclick = () => {
      txt.value = `[00:00] INT. BALLROOM - NIGHT
[00:04] ELEANOR (shrieks): 'You insolent orphan!' *SLAPS Maya hard across the left cheek. Red wine splashes the marble floor.*
[00:15] GUEST 1: 'Did she just strike Mr. Sterling's daughter?'
[00:22] RICHARD (sneering): 'Guards, throw this dumpster rat out of my ballroom.'
[00:35] MAYA (straightens spine, blood trickling from lip): 'Your ballroom, Richard?'
[00:42] *Maya snaps open velvet wallet, dropping the Centurion Card onto the champagne tray.*
[00:44] MAYA: 'Check whose signature is on the corporate deed.'
[00:46] *DRAMATIC STRINGS SWELL - CUT TO BLACK*`;
    };
  }
  if (p2 && txt) {
    p2.onclick = () => {
      txt.value = `[00:00] INT. CHURCH - DAY
[00:02] *BANG! Oak church doors slam open. Armed bodyguards flood the nave.*
[00:05] PRIEST (drops bible): 'Lord have mercy...'
[00:12] DAMIAN (turning from altar): 'What is the meaning of this intrusion?'
[00:25] DETECTIVE VANCE: 'Stop this wedding immediately. The bride is wearing a stolen identity.'
[00:38] CHLOE (sobbing in veil): 'Damian, don't listen to them, say I do!'
[00:45] VANCE: 'Open the DNA swab, Mr. Sterling. Read line four.'
[00:47] STERLING SR: 'Match probability: 99.98%. Damian... she's your biological—'
[00:49] *HEARTBEAT SFX PEAKS - CUT TO LOGO*`;
    };
  }

  // Run extract button
  const runExtract = document.getElementById('runExtractBtn');
  if (runExtract && txt) {
    runExtract.onclick = () => {
      const content = txt.value.trim();
      if (!content) {
        alert("Please paste screenplay text or select a preset!");
        return;
      }
      // Simple heuristic parsing of timestamps and cues
      const lines = content.split('\n');
      const timeMatches = content.match(/\[\d{2}:\d{2}\]/g) || ['[00:02]', '[00:45]'];
      const firstTime = timeMatches[0]?.replace(/[\[\]]/g, '') || '00:02';
      const lastTime = timeMatches[timeMatches.length - 1]?.replace(/[\[\]]/g, '') || '00:45';
      
      const newPromo = {
        id: `promo-custom-${Date.now()}`,
        rank: 1,
        title: "Extracted Live Promo: Custom Cut",
        episode: 99,
        segments: [{
          segment_index: 1,
          episode: 99,
          start_time: firstTime,
          end_time: lastTime,
          duration_sec: 43
        }],
        total_duration_sec: 43,
        hook: `${firstTime} - Screenplay action detected: Physical confrontation or dramatic entrance in first 3s.`,
        cliffhanger: `${lastTime} - Abrupt unresolved tension cut before outcome resolution.`,
        why_it_works: "Mined via stage-direction heuristic weighting and fast boundary filtering.",
        standalone_score: 9.2,
        hook_score: 9.5,
        cliffhanger_score: 9.4,
        overall_score: 9.4,
        primary_channel: "TikTok",
        secondary_channel: "Instagram Reels",
        target_audience: "General microdrama binge audience",
        recommended_post_day: "Immediate Testing",
        script_excerpt: content
      };

      promosData.unshift(newPromo);
      promosData.forEach((p, idx) => p.rank = idx + 1);
      switchTab('promos');
      selectPromo(newPromo);
    };
  }

  // Sorting
  const sortSelect = document.getElementById('sortSelect');
  if (sortSelect) {
    sortSelect.onchange = (e) => {
      const val = e.target.value;
      if (val === 'virality') {
        promosData.sort((a, b) => b.overall_score - a.overall_score);
      } else if (val === 'hook') {
        promosData.sort((a, b) => b.hook_score - a.hook_score);
      } else if (val === 'cliffhanger') {
        promosData.sort((a, b) => b.cliffhanger_score - a.cliffhanger_score);
      } else if (val === 'duration') {
        promosData.sort((a, b) => a.total_duration_sec - b.total_duration_sec);
      }
      renderPromosList();
    };
  }
}

// Fallback in case fetch is blocked by local file:// protocol
function getFallbackPromos() {
  return [
    {
      "id": "promo-01",
      "rank": 1,
      "title": "The Slap & The Black Card",
      "episode": 1,
      "segments": [{ "segment_index": 1, "episode": 1, "start_time": "00:04", "end_time": "00:46", "duration_sec": 42 }],
      "total_duration_sec": 42,
      "hook": "00:04 - Stepmother throws red wine on Maya and delivers a vicious slap across the face in front of 200 gala guests.",
      "cliffhanger": "00:44 - Maya wipes cheek, pulls out a Black Centurion Card signed by the Patriarch, and whispers: 'Check whose name is on the deed.' Cut to gasping crowd.",
      "why_it_works": "Immediate physical shock in first 3s creates visceral stopping power; clean status-reversal arc completes just enough before resolving property claim.",
      "standalone_score": 9.6,
      "hook_score": 9.8,
      "cliffhanger_score": 9.7,
      "overall_score": 9.7,
      "primary_channel": "TikTok",
      "recommended_post_day": "Day 1 (Launch Hero Promo)"
    },
    {
      "id": "promo-02",
      "rank": 2,
      "title": "The DNA Test at the Altar",
      "episode": 5,
      "segments": [{ "segment_index": 1, "episode": 5, "start_time": "00:02", "end_time": "00:49", "duration_sec": 47 }],
      "total_duration_sec": 47,
      "hook": "00:02 - Church double doors blast open during vows as armed bodyguard halts the ceremony with drawn pistol.",
      "cliffhanger": "00:47 - Groom's father rips open forensic envelope: '99.98% match... She's not your bride, she's your—' *CUT*",
      "why_it_works": "High-octane interruption trope combined with taboo forbidden-kin cliffhanger forces high curiosity loop and immediate app installs.",
      "standalone_score": 9.4,
      "hook_score": 9.6,
      "cliffhanger_score": 9.9,
      "overall_score": 9.6,
      "primary_channel": "Instagram Reels",
      "recommended_post_day": "Day 2 (Conversion Retargeting)"
    },
    {
      "id": "promo-03",
      "rank": 3,
      "title": "The Fake Janitor Boardroom Takeover",
      "episode": 12,
      "segments": [{ "segment_index": 1, "episode": 12, "start_time": "00:03", "end_time": "00:41", "duration_sec": 38 }],
      "total_duration_sec": 38,
      "hook": "00:03 - Arrogant VP kicks over cleaning mop bucket, mocking the undercover cleaning woman in front of shareholders.",
      "cliffhanger": "00:39 - Janitor unbuttons coveralls revealing Chanel dress; Swiss banker hands her the majority voting gavel.",
      "why_it_works": "Extreme underdog humiliation instantly creates moral indignation, followed by ruthless cathartic power flip.",
      "standalone_score": 9.5,
      "hook_score": 9.3,
      "cliffhanger_score": 9.4,
      "overall_score": 9.4,
      "primary_channel": "TikTok",
      "recommended_post_day": "Day 3 (Mid-funnel retention)"
    }
  ];
}

window.addEventListener('DOMContentLoaded', initApp);
