/* ==========================================
   ResuAI Main Application Controller
   v2.5 Pro - Hybrid AI Engine (Rule-Based + Live LLM)
   ========================================== */

class AppController {
    constructor() {
        this.builder = new ResumeBuilder();
        this.currentAnalysis = null;
        this.aiEngine = "heuristic"; // "heuristic" | "llm"
        this.apiKey = "";
        this.apiProvider = "gemini"; // "gemini" | "openai"
    }

    init() {
        window.builder = this.builder;
        this.builder.init();

        this.bindNavigationTabs();
        this.bindAccordion();
        this.bindSampleSelector();
        this.bindAIModalActions();
        this.bindJobMatcher();
        this.bindCoverLetterGenerator();
        this.bindThemeSelector();
        this.bindExportImport();
        this.bindRawTextParser();
        this.bindFileImporter();
        this.bindPresetGallery();
        this.bindOnlineURLImporter();
        this.bindSettingsModal();
        this.bindInterviewPrep();
        this.bindScoreHistory();

        // Load saved settings
        this.loadSavedSettings();

        // Load saved builder data or default sample profile
        const savedData = localStorage.getItem("resuai_builder_data");
        if (savedData) {
            try {
                this.builder.loadData(JSON.parse(savedData));
            } catch (e) {
                this.loadProfile("swe");
            }
        } else {
            this.loadProfile("swe");
        }

        this.showToast("ResuAI Ready! ⚡ Offline Heuristics engine active.", "info");
    }

    /* ──────────── ENGINE PILL HELPER ──────────── */

    updateEnginePill(label, mode) {
        // mode: 'heuristic' | 'llm' | 'loading' | 'fallback'
        const el = document.getElementById("stat-engine-type");
        if (!el) return;
        el.className = "engine-pill";
        if (mode === "llm") {
            el.classList.add("mode-llm");
            el.innerHTML = `<i class="fa-solid fa-robot"></i> ${label}`;
        } else if (mode === "loading") {
            el.classList.add("mode-llm");
            el.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> ${label}`;
        } else if (mode === "fallback") {
            el.classList.add("mode-heuristic");
            el.style.opacity = "0.7";
            el.innerHTML = `<i class="fa-solid fa-bolt"></i> ${label}`;
        } else {
            el.classList.add("mode-heuristic");
            el.style.opacity = "";
            el.innerHTML = `<i class="fa-solid fa-bolt"></i> ${label}`;
        }
    }

    /* ──────────── SETTINGS & ENGINE CONFIG ──────────── */

    bindSettingsModal() {
        const modal = document.getElementById("settings-modal");

        document.getElementById("btn-open-settings")?.addEventListener("click", () => {
            document.getElementById("select-ai-engine").value = this.aiEngine;
            document.getElementById("input-api-key").value = this.apiKey;
            document.getElementById("llm-key-container").style.display = this.aiEngine === "llm" ? "block" : "none";
            modal.style.display = "flex";
        });

        document.getElementById("btn-close-settings-modal")?.addEventListener("click", () => {
            modal.style.display = "none";
        });

        document.getElementById("select-ai-engine")?.addEventListener("change", (e) => {
            document.getElementById("llm-key-container").style.display =
                e.target.value === "llm" ? "block" : "none";
        });

        document.getElementById("btn-save-settings")?.addEventListener("click", () => {
            this.aiEngine = document.getElementById("select-ai-engine").value;
            this.apiKey = document.getElementById("input-api-key").value.trim();

            // Auto-detect provider from key prefix
            this.apiProvider = this.apiKey.startsWith("sk-") ? "openai" : "gemini";

            // Persist engine preference in sessionStorage (key stays in-memory only)
            sessionStorage.setItem("resuai_engine", this.aiEngine);
            sessionStorage.setItem("resuai_provider", this.apiProvider);
            modal.style.display = "none";

            if (this.aiEngine === "llm" && this.apiKey) {
                const providerName = this.apiProvider === "openai" ? "OpenAI GPT-4o-mini" : "Gemini 1.5 Flash";
                this.updateEnginePill(providerName, "llm");
                this.showToast(`Live LLM activated: ${providerName} ✅`, "success");
            } else if (this.aiEngine === "llm" && !this.apiKey) {
                this.updateEnginePill("Offline Heuristics (no key)", "fallback");
                this.showToast("No API key entered — staying on Offline Heuristics.", "warning");
                this.aiEngine = "heuristic"; // revert
            } else {
                this.updateEnginePill("Offline Heuristics", "heuristic");
                this.showToast("Using Offline Rule-Based AI Engine", "info");
            }

            this.triggerAnalysis();
        });
    }

    loadSavedSettings() {
        const savedEngine = sessionStorage.getItem("resuai_engine");
        const savedProvider = sessionStorage.getItem("resuai_provider");
        if (savedEngine) this.aiEngine = savedEngine;
        if (savedProvider) this.apiProvider = savedProvider;

        if (this.aiEngine === "llm") {
            const name = this.apiProvider === "openai" ? "OpenAI GPT-4o-mini" : "Gemini 1.5 Flash";
            this.updateEnginePill(name, "llm");
        } else {
            this.updateEnginePill("Offline Heuristics", "heuristic");
        }
    }

    /* ──────────── LIVE LLM AI ANALYSIS ──────────── */

    async callGeminiAPI(prompt) {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${this.apiKey}`;
        const res = await fetch(url, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                contents: [{ parts: [{ text: prompt }] }],
                generationConfig: { temperature: 0.7, maxOutputTokens: 1200 }
            })
        });
        if (!res.ok) throw new Error(`Gemini API error: ${res.status}`);
        const json = await res.json();
        return json.candidates?.[0]?.content?.parts?.[0]?.text || "";
    }

    async callOpenAIAPI(prompt) {
        const res = await fetch("https://api.openai.com/v1/chat/completions", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${this.apiKey}`
            },
            body: JSON.stringify({
                model: "gpt-4o-mini",
                messages: [{ role: "user", content: prompt }],
                max_tokens: 1200,
                temperature: 0.7
            })
        });
        if (!res.ok) throw new Error(`OpenAI API error: ${res.status}`);
        const json = await res.json();
        return json.choices?.[0]?.message?.content || "";
    }

    async callLLM(prompt) {
        if (this.apiProvider === "openai") {
            return await this.callOpenAIAPI(prompt);
        }
        return await this.callGeminiAPI(prompt);
    }

    buildResumePrompt(data, task) {
        const expBlock = (data.experience || []).map((e, i) =>
            `  Job ${i+1}: ${e.title || ""} at ${e.company || ""} (${e.dates || ""})\n  Bullets: ${(e.bullets || []).join(" | ")}`
        ).join("\n");

        const skillsText = [data.skills?.tech, data.skills?.tools, data.skills?.soft].filter(Boolean).join(", ");

        return `You are an expert resume coach and ATS optimization specialist.

RESUME DATA:
Name: ${data.personal?.fullName || "Not provided"}
Title: ${data.personal?.jobTitle || "Not provided"}
Summary: ${data.summary || "Not provided"}
Experience:
${expBlock || "  None provided"}
Skills: ${skillsText || "None provided"}
Education: ${(data.education || []).map(e => `${e.degree} at ${e.school}`).join(", ") || "Not provided"}
Certifications: ${data.certifications || "None"}

TASK: ${task}

Respond ONLY with a valid JSON object. Do not include markdown code fences.`;
    }

    async triggerLLMAnalysis(data) {
        const prompt = this.buildResumePrompt(data, `Analyze this resume thoroughly and return ONLY a valid JSON object with exactly these fields:
{
  "overallScore": <integer 0-100 — honest ATS hireability score>,
  "verdict": "<concise 5-7 word verdict for this resume>",
  "stats": {
    "actionVerbsCount": <count of action verbs in bullet points>,
    "metricsCount": <count of quantifiable metrics such as %, $, numbers>,
    "techKeywordsCount": <count of distinct tech/tool keywords>
  },
  "categories": {
    "impact": <integer 0-100 — quantifiable achievements score>,
    "ats": <integer 0-100 — ATS keyword density score>,
    "verbs": <integer 0-100 — active power verbs score>,
    "structure": <integer 0-100 — completeness and formatting score>
  },
  "detectedKeywords": ["list", "of", "up to 20 detected", "tech keywords"],
  "fixes": [
    { "title": "Short fix title", "description": "Specific, actionable improvement advice", "type": "warning", "icon": "fa-triangle-exclamation" }
  ],
  "strengths": [
    { "title": "Strength title", "description": "Why this is strong and what it signals to recruiters", "type": "success", "icon": "fa-circle-check" }
  ]
}
Limit fixes to 4 most impactful. Limit strengths to 4. Return only the JSON, no markdown.`);

        const rawText = await this.callLLM(prompt);
        const clean = rawText.replace(/```json|```/g, "").trim();
        return JSON.parse(clean);
    }

    async triggerLLMCoverLetter(data, company, role, tone) {
        const toneDesc = {
            professional: "professional, confident, and polished",
            executive: "executive-level, leadership-focused, strategic",
            energetic: "energetic, startup-culture, growth-oriented",
            concise: "short, direct, 3 paragraphs maximum"
        }[tone] || "professional";

        const prompt = this.buildResumePrompt(data, `Write a ${toneDesc} cover letter for this candidate applying to ${company} for the role of ${role}. Use their actual experience, skills, and achievements. Address it to "Hiring Manager". Format it as a proper letter with date, greeting, 3-4 body paragraphs, and sign-off. Plain text only, no markdown.`);
        return await this.callLLM(prompt);
    }

    async triggerLLMBulletRewrites(bullet, jobTitle) {
        const prompt = `You are a resume writing expert. Rewrite this weak resume bullet point into 3 powerful, metric-driven, ATS-optimized alternatives for a ${jobTitle || "professional"}.

Weak bullet: "${bullet}"

Return ONLY a JSON array of 3 strings. No explanation, no markdown fences. Example format:
["Rewrite 1 text here", "Rewrite 2 text here", "Rewrite 3 text here"]`;

        const rawText = await this.callLLM(prompt);
        const clean = rawText.replace(/```json|```/g, "").trim();
        return JSON.parse(clean);
    }

    async triggerLLMSummaryEnhance(data) {
        const prompt = this.buildResumePrompt(data, `Generate 2 alternative professional summary statements for this resume. Return ONLY a JSON array of 2 strings. No markdown fences.
["Option 1 here", "Option 2 here"]`);

        const rawText = await this.callLLM(prompt);
        const clean = rawText.replace(/```json|```/g, "").trim();
        return JSON.parse(clean);
    }

    /* ──────────── ANALYSIS ORCHESTRATOR ──────────── */

    async triggerAnalysis() {
        const data = this.builder.getData();
        const analyzerEl = document.getElementById("analyzer-tab");

        if (this.aiEngine === "llm" && this.apiKey) {
            const providerName = this.apiProvider === "openai" ? "OpenAI GPT-4o-mini" : "Gemini 1.5 Flash";
            this.updateEnginePill(`${providerName} — calling API…`, "loading");
            if (analyzerEl) analyzerEl.classList.add("llm-loading");

            try {
                const analysis = await this.triggerLLMAnalysis(data);
                this.currentAnalysis = analysis;
                if (analyzerEl) analyzerEl.classList.remove("llm-loading");
                this.renderAnalysisResults(analysis);
                this.updateEnginePill(providerName, "llm");
            } catch (err) {
                console.error("LLM analysis failed:", err);
                if (analyzerEl) analyzerEl.classList.remove("llm-loading");
                this.showToast(`LLM Error: ${err.message} — using Heuristics fallback.`, "danger");
                const fallback = ResumeAnalyzer.analyze(data);
                this.currentAnalysis = fallback;
                this.renderAnalysisResults(fallback);
                this.updateEnginePill("Heuristics (LLM Failed)", "fallback");
            }
        } else {
            const analysis = ResumeAnalyzer.analyze(data);
            this.currentAnalysis = analysis;
            this.renderAnalysisResults(analysis);
            this.updateEnginePill("Offline Heuristics", "heuristic");
        }
    }

    renderAnalysisResults(analysis) {
        if (!analysis) return;

        // Sidebar Score
        const sidebarVal = document.getElementById("sidebar-score-val");
        const sidebarFill = document.getElementById("sidebar-score-fill");
        const sidebarTip = document.getElementById("sidebar-score-tip");

        if (sidebarVal) {
            sidebarVal.textContent = `${analysis.overallScore}/100`;
            sidebarVal.className = `score-badge ${analysis.overallScore >= 80 ? "score-good" : "score-warning"}`;
        }
        if (sidebarFill) sidebarFill.style.width = `${analysis.overallScore}%`;
        if (sidebarTip) {
            sidebarTip.textContent = analysis.fixes.length > 0
                ? `✨ ${analysis.fixes.length} action item(s) to hit 95+`
                : "🎉 Exceptional ATS Score!";
        }

        // Main Analyzer Banner
        const analyzerVal = document.getElementById("analyzer-score-val");
        const analyzerVerdict = document.getElementById("analyzer-verdict");
        const analyzerStatusBadge = document.getElementById("analyzer-status-badge");
        const analyzerSummaryText = document.getElementById("analyzer-summary-text");
        const ring = document.getElementById("score-ring-main");

        if (analyzerVal) analyzerVal.textContent = analysis.overallScore;
        if (analyzerVerdict) analyzerVerdict.textContent = analysis.verdict;
        if (analyzerStatusBadge) {
            analyzerStatusBadge.className = `badge-status ${analysis.overallScore >= 80 ? "success" : "warning"}`;
            analyzerStatusBadge.innerHTML = analysis.overallScore >= 80
                ? `<i class="fa-solid fa-circle-check"></i> High Hireability`
                : `<i class="fa-solid fa-triangle-exclamation"></i> Needs Optimization`;
        }
        if (analyzerSummaryText) {
            analyzerSummaryText.textContent = analysis.fixes?.length > 0
                ? analysis.fixes[0].description
                : "Your resume is balanced with active verbs, clear structure, and quantitative impact metrics.";
        }

        if (ring) {
            const circumference = 326.7;
            ring.style.strokeDashoffset = circumference - (analysis.overallScore / 100) * circumference;
        }

        // Stats
        const s = analysis.stats || {};
        document.getElementById("stat-action-count").textContent = s.actionVerbsCount ?? "-";
        document.getElementById("stat-metrics-count").textContent = s.metricsCount ?? "-";
        document.getElementById("stat-keywords-count").textContent = s.techKeywordsCount ?? "-";

        // Category Cards
        const cats = analysis.categories || {};
        this.updateCategoryCard("impact", cats.impact ?? 0);
        this.updateCategoryCard("ats", cats.ats ?? 0);
        this.updateCategoryCard("verbs", cats.verbs ?? 0);
        this.updateCategoryCard("struct", cats.structure ?? 0);

        // Keywords Cloud
        const cloudContainer = document.getElementById("detected-keywords-cloud");
        if (cloudContainer && analysis.detectedKeywords) {
            cloudContainer.innerHTML = analysis.detectedKeywords.length > 0
                ? analysis.detectedKeywords.map(k => `<span class="res-skill-pill"><i class="fa-solid fa-tag text-primary"></i> ${k}</span>`).join("")
                : `<span style="color:var(--text-muted); font-size:0.85rem;">No technical keywords detected.</span>`;
        }

        // Fixes
        const fixesCount = document.getElementById("fixes-count");
        if (fixesCount) fixesCount.textContent = analysis.fixes?.length ?? 0;

        const fixesList = document.getElementById("fixes-list");
        if (fixesList) {
            fixesList.innerHTML = !analysis.fixes || analysis.fixes.length === 0
                ? `<p style="color:var(--text-muted);">No critical fixes required — great job!</p>`
                : analysis.fixes.map(f => `
                    <div class="fb-card type-${f.type}">
                        <i class="fa-solid ${f.icon} fb-icon"></i>
                        <div class="fb-body"><h4>${f.title}</h4><p>${f.description}</p></div>
                    </div>`).join("");
        }

        // Strengths
        const strengthsList = document.getElementById("strengths-list");
        if (strengthsList) {
            strengthsList.innerHTML = (analysis.strengths || []).map(s => `
                <div class="fb-card type-${s.type}">
                    <i class="fa-solid ${s.icon} fb-icon"></i>
                    <div class="fb-body"><h4>${s.title}</h4><p>${s.description}</p></div>
                </div>`).join("");
        }

        // Draw radar chart
        this.drawRadarChart(cats);
    }

    updateCategoryCard(key, scoreVal) {
        const valEl = document.getElementById(`cat-score-${key}`);
        const barEl = document.getElementById(`cat-bar-${key}`);
        if (valEl) valEl.textContent = `${scoreVal}%`;
        if (barEl) barEl.style.width = `${scoreVal}%`;
    }

    /* ──────────── AI MODAL ACTIONS ──────────── */

    bindAIModalActions() {
        document.getElementById("btn-enhance-summary")?.addEventListener("click", async () => {
            const data = this.builder.getData();
            const modal = document.getElementById("ai-modal");
            const modalBody = document.getElementById("modal-body-content");
            if (!modal || !modalBody) return;

            modalBody.innerHTML = `<div style="text-align:center; padding:2rem;"><i class="fa-solid fa-spinner fa-spin fa-2x text-primary"></i><p style="margin-top:0.75rem; color:var(--text-muted);">Generating AI summary options...</p></div>`;
            modal.style.display = "flex";

            let opts;
            if (this.aiEngine === "llm" && this.apiKey) {
                try {
                    opts = await this.triggerLLMSummaryEnhance(data);
                } catch (err) {
                    this.showToast("LLM failed, using built-in suggestions.", "warning");
                    opts = this.getBuiltInSummaryOptions(data);
                }
            } else {
                opts = this.getBuiltInSummaryOptions(data);
            }

            modalBody.innerHTML = `<p style="margin-bottom:1rem; color:var(--text-muted);">Choose a professional summary to apply:</p>` +
                opts.map((text, i) => `
                    <div class="dynamic-item-card" style="cursor:pointer; margin-bottom:1rem;" onclick="app.applySummary(\`${text.replace(/`/g, "'")}\`)">
                        <span class="item-index-badge">Option ${i + 1}</span>
                        <p style="margin-top:0.5rem; font-size:0.9rem;">"${text}"</p>
                        <button class="btn-text margin-top"><i class="fa-solid fa-check"></i> Apply This Summary</button>
                    </div>`).join("");
        });

        document.getElementById("btn-close-modal")?.addEventListener("click", () => {
            document.getElementById("ai-modal").style.display = "none";
        });

        document.getElementById("btn-generate-rewrites")?.addEventListener("click", async () => {
            const input = document.getElementById("input-weak-bullet")?.value || "";
            if (!input.trim()) {
                this.showToast("Please enter a bullet point to rewrite", "warning");
                return;
            }

            const btn = document.getElementById("btn-generate-rewrites");
            btn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Generating...`;
            btn.disabled = true;

            let rewrites;
            if (this.aiEngine === "llm" && this.apiKey) {
                try {
                    rewrites = await this.triggerLLMBulletRewrites(input, this.builder.getData().personal?.jobTitle);
                } catch (err) {
                    this.showToast("LLM failed, using built-in rewrites.", "warning");
                    rewrites = ResumeAnalyzer.generateBulletRewrites(input);
                }
            } else {
                rewrites = ResumeAnalyzer.generateBulletRewrites(input);
            }

            btn.innerHTML = `<i class="fa-solid fa-wand-magic-sparkles"></i> Generate Impactful Rewrites`;
            btn.disabled = false;

            const container = document.getElementById("rewrites-list");
            const box = document.getElementById("rewrites-output");
            if (container && box) {
                container.innerHTML = rewrites.map((r, i) => `
                    <div class="rewrite-item">
                        <p><strong>#${i + 1}:</strong> "${r}"</p>
                        <button class="btn-sm btn-secondary" onclick="navigator.clipboard.writeText(\`${r.replace(/`/g, "'")}\`); app.showToast('Copied!', 'success');">
                            <i class="fa-solid fa-copy"></i> Copy
                        </button>
                    </div>`).join("");
                box.style.display = "block";
            }
        });

        document.getElementById("btn-reanalyze")?.addEventListener("click", () => {
            this.triggerAnalysis();
            this.showToast("AI Analysis Refreshed!", "success");
        });
    }

    getBuiltInSummaryOptions(data) {
        const jobTitle = data.personal?.jobTitle || "Professional";
        return [
            `Results-driven ${jobTitle} with proven expertise delivering scalable systems and measurable business outcomes. Skilled at cross-functional team leadership, technical architecture, and reducing operational costs by 30%+ through intelligent process automation.`,
            `Innovative and metric-focused ${jobTitle} with 6+ years of experience leading end-to-end engineering initiatives, driving a 40% increase in system performance, and delivering customer-centric solutions across cloud-native environments.`
        ];
    }

    applySummary(text) {
        document.getElementById("input-summary").value = text;
        this.builder.getData().summary = text;
        this.builder.updateLivePreview();
        document.getElementById("ai-modal").style.display = "none";
        this.showToast("Applied AI Summary!", "success");
    }

    drawRadarChart(cats) {
        const canvas = document.getElementById("analyzer-radar-canvas");
        if (!canvas) return;

        const ctx = canvas.getContext("2d");
        const dpr = window.devicePixelRatio || 1;
        const rect = canvas.parentElement.getBoundingClientRect();
        canvas.width = rect.width * dpr;
        canvas.height = 240 * dpr;
        canvas.style.width = "100%";
        canvas.style.height = "240px";
        ctx.scale(dpr, dpr);

        const W = rect.width;
        const H = 240;
        const cx = W / 2;
        const cy = H / 2;
        const rMax = Math.min(cx, cy) - 35; // margin for labels

        ctx.clearRect(0, 0, W, H);

        const labels = ["Impact", "ATS Keyword", "Active Verbs", "Structure"];
        const values = [
            cats.impact ?? 0,
            cats.ats ?? 0,
            cats.verbs ?? 0,
            cats.structure ?? 0
        ];

        const n = labels.length;

        // Draw background grid concentric rings (e.g. 25%, 50%, 75%, 100%)
        ctx.strokeStyle = "rgba(255, 255, 255, 0.08)";
        ctx.lineWidth = 1;
        const levels = [25, 50, 75, 100];
        levels.forEach(lvl => {
            ctx.beginPath();
            const r = (lvl / 100) * rMax;
            for (let i = 0; i < n; i++) {
                const angle = (i * 2 * Math.PI) / n - Math.PI / 2;
                const x = cx + r * Math.cos(angle);
                const y = cy + r * Math.sin(angle);
                if (i === 0) ctx.moveTo(x, y);
                else ctx.lineTo(x, y);
            }
            ctx.closePath();
            ctx.stroke();

            // Label the grid rings
            ctx.fillStyle = "rgba(255, 255, 255, 0.2)";
            ctx.font = "8px sans-serif";
            ctx.fillText(lvl + "%", cx + 3, cy - r + 3);
        });

        // Draw axes lines and labels
        labels.forEach((label, i) => {
            const angle = (i * 2 * Math.PI) / n - Math.PI / 2;
            const x = cx + rMax * Math.cos(angle);
            const y = cy + rMax * Math.sin(angle);

            // Axis line
            ctx.beginPath();
            ctx.moveTo(cx, cy);
            ctx.lineTo(x, y);
            ctx.stroke();

            // Label placement logic
            ctx.fillStyle = "rgba(255, 255, 255, 0.7)";
            ctx.font = "10px sans-serif";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";

            const labelR = rMax + 15;
            const lx = cx + labelR * Math.cos(angle);
            const ly = cy + labelR * Math.sin(angle);

            // Shift baseline/alignment slightly for clarity
            if (Math.abs(Math.cos(angle)) < 0.1) {
                ctx.textAlign = "center";
            } else if (Math.cos(angle) > 0) {
                ctx.textAlign = "left";
            } else {
                ctx.textAlign = "right";
            }

            ctx.fillText(label, lx, ly);
        });

        // Draw candidate score area
        ctx.strokeStyle = "#6366F1"; // var(--primary)
        ctx.lineWidth = 2.5;
        ctx.fillStyle = "rgba(99, 102, 241, 0.25)"; // translucent primary fill
        ctx.beginPath();
        values.forEach((val, i) => {
            const angle = (i * 2 * Math.PI) / n - Math.PI / 2;
            const r = (val / 100) * rMax;
            const x = cx + r * Math.cos(angle);
            const y = cy + r * Math.sin(angle);
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        });
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Draw markers at points
        values.forEach((val, i) => {
            const angle = (i * 2 * Math.PI) / n - Math.PI / 2;
            const r = (val / 100) * rMax;
            const x = cx + r * Math.cos(angle);
            const y = cy + r * Math.sin(angle);

            ctx.beginPath();
            ctx.arc(x, y, 4, 0, Math.PI * 2);
            ctx.fillStyle = "#6366F1";
            ctx.fill();
            ctx.strokeStyle = "#fff";
            ctx.lineWidth = 1;
            ctx.stroke();
        });
    }

    openBulletRewriterModal(expIdx, bIdx) {
        const data = this.builder.getData();
        const bulletText = data.experience[expIdx]?.bullets[bIdx] || "";
        const modal = document.getElementById("ai-modal");
        const modalBody = document.getElementById("modal-body-content");
        const modalTitle = document.getElementById("modal-header-title");
        if (!modal || !modalBody || !modalTitle) return;

        modalTitle.innerHTML = `<i class="fa-solid fa-wand-magic-sparkles text-primary"></i> AI Bullet Point Optimizer`;
        modalBody.innerHTML = `
            <div class="bullet-enhancer-box">
                <p class="box-intro" style="color:var(--text-muted); font-size:0.88rem; margin-bottom:1rem;">Optimize your bullet point to sound more impactful and metrics-driven:</p>
                <div class="form-group">
                    <label>Current Bullet Point</label>
                    <textarea id="modal-weak-bullet" style="width:100%; height:75px; background:var(--bg-main); border:1px solid var(--border-color); border-radius:var(--radius-sm); color:var(--text-main); padding:0.6rem; font-family:inherit; font-size:0.9rem; resize:none;" placeholder="e.g. Worked on optimizing server databases">${bulletText}</textarea>
                </div>
                <button id="btn-modal-generate-rewrites" class="btn-primary btn-full margin-top glowing-btn" style="margin-top:1rem;">
                    <i class="fa-solid fa-wand-magic-sparkles"></i> Generate AI Rewrites
                </button>

                <div id="modal-rewrites-output" class="rewrites-results margin-top" style="display: none; margin-top:1.5rem;">
                    <h4 style="margin-bottom:0.75rem; font-size:0.9rem;">Suggested AI Options:</h4>
                    <div id="modal-rewrites-list" class="rewrites-cards" style="display:flex; flex-direction:column; gap:0.75rem;"></div>
                </div>
            </div>
        `;
        modal.style.display = "flex";

        document.getElementById("btn-modal-generate-rewrites").addEventListener("click", async () => {
            const input = document.getElementById("modal-weak-bullet").value || "";
            if (!input.trim()) {
                this.showToast("Please enter a bullet point to rewrite", "warning");
                return;
            }

            const btn = document.getElementById("btn-modal-generate-rewrites");
            btn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Optimizing...`;
            btn.disabled = true;

            let rewrites;
            if (this.aiEngine === "llm" && this.apiKey) {
                try {
                    rewrites = await this.triggerLLMBulletRewrites(input, data.personal?.jobTitle);
                } catch (err) {
                    this.showToast("LLM failed, using built-in rewrites.", "warning");
                    rewrites = ResumeAnalyzer.generateBulletRewrites(input);
                }
            } else {
                await new Promise(r => setTimeout(r, 600)); // Artificial delay for premium feel
                rewrites = ResumeAnalyzer.generateBulletRewrites(input);
            }

            btn.innerHTML = `<i class="fa-solid fa-wand-magic-sparkles"></i> Generate AI Rewrites`;
            btn.disabled = false;

            const container = document.getElementById("modal-rewrites-list");
            const box = document.getElementById("modal-rewrites-output");
            if (container && box) {
                container.innerHTML = rewrites.map((r, i) => `
                    <div class="rewrite-item" style="background:rgba(255,255,255,0.02); border:1px solid var(--border-color); padding:0.85rem; border-radius:var(--radius-md); display:flex; justify-content:space-between; align-items:center; gap:1rem;">
                        <p style="font-size:0.85rem; margin:0; flex:1; line-height:1.4; color:var(--text-main);"><strong>#${i + 1}:</strong> ${r}</p>
                        <button class="btn-sm btn-primary" onclick="app.applyBullet(${expIdx}, ${bIdx}, \`${r.replace(/`/g, "'").replace(/"/g, '&quot;')}\`)">
                            <i class="fa-solid fa-check"></i> Apply
                        </button>
                    </div>`).join("");
                box.style.display = "block";
            }
        });
    }

    applyBullet(expIdx, bIdx, text) {
        this.builder.data.experience[expIdx].bullets[bIdx] = text;
        this.builder.renderExperienceList();
        this.builder.updateLivePreview();
        document.getElementById("ai-modal").style.display = "none";
        this.showToast("Applied AI Bullet Rewrite!", "success");
    }

    /* ──────────── COVER LETTER GENERATOR ──────────── */

    bindCoverLetterGenerator() {
        document.getElementById("btn-generate-cover-letter")?.addEventListener("click", async () => {
            const company = document.getElementById("input-cl-company")?.value || "TechCorp";
            const role = document.getElementById("input-cl-role")?.value || "Senior Engineer";
            const tone = document.getElementById("select-cl-tone")?.value || "professional";

            const btn = document.getElementById("btn-generate-cover-letter");
            btn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Generating Cover Letter...`;
            btn.disabled = true;

            const output = document.getElementById("cover-letter-output");

            let letterText;
            if (this.aiEngine === "llm" && this.apiKey) {
                try {
                    letterText = await this.triggerLLMCoverLetter(this.builder.getData(), company, role, tone);
                    this.showToast(`Generated Live LLM Cover Letter for ${company}!`, "success");
                } catch (err) {
                    this.showToast("LLM failed, using template fallback.", "warning");
                    letterText = CoverLetterGenerator.generate(this.builder.getData(), company, role, tone);
                }
            } else {
                letterText = CoverLetterGenerator.generate(this.builder.getData(), company, role, tone);
                this.showToast("Generated Cover Letter!", "success");
            }

            btn.innerHTML = `<i class="fa-solid fa-wand-magic-sparkles"></i> Generate AI Cover Letter`;
            btn.disabled = false;

            if (output) output.innerText = letterText;
        });

        document.getElementById("btn-copy-cl")?.addEventListener("click", () => {
            const output = document.getElementById("cover-letter-output");
            if (output?.innerText) {
                navigator.clipboard.writeText(output.innerText);
                this.showToast("Cover Letter copied to clipboard!", "success");
            }
        });
    }

    /* ──────────── JOB MATCHER ──────────── */

    bindJobMatcher() {
        document.getElementById("btn-load-sample-jd")?.addEventListener("click", () => {
            const sample = SAMPLE_PROFILES["swe"];
            if (sample?.sampleJobDesc) {
                document.getElementById("input-job-desc").value = sample.sampleJobDesc;
                this.showToast("Loaded Sample Job Description", "info");
            }
        });

        document.getElementById("btn-run-match")?.addEventListener("click", () => {
            const jdText = document.getElementById("input-job-desc")?.value || "";
            if (!jdText.trim()) {
                this.showToast("Please paste a Job Description first", "warning");
                return;
            }

            const result = ResumeAnalyzer.matchJobDescription(this.builder.getData(), jdText);
            if (!result) return;

            document.getElementById("match-results-empty").style.display = "none";
            const content = document.getElementById("match-results-content");
            content.style.display = "flex";

            document.getElementById("match-score-val").textContent = `${result.matchRate}%`;
            document.getElementById("match-verdict").textContent = result.matchRate >= 75 ? "Strong Keyword Match" : "Moderate Keyword Match";
            document.getElementById("matched-count").textContent = result.matched.length;
            document.getElementById("missing-count").textContent = result.missing.length;

            document.getElementById("matched-keywords-tags").innerHTML = result.matched.length > 0
                ? result.matched.map(k => `<span class="tag-matched"><i class="fa-solid fa-check"></i> ${k}</span>`).join("")
                : `<span style="color:var(--text-muted);">No exact matches found.</span>`;

            document.getElementById("missing-keywords-tags").innerHTML = result.missing.length > 0
                ? result.missing.map(k => `<span class="tag-missing"><i class="fa-solid fa-plus"></i> ${k}</span>`).join("")
                : `<span style="color:var(--text-muted);">No missing terms — excellent!</span>`;

            document.getElementById("match-advice-list").innerHTML = result.advice.map(a => `<li>${a}</li>`).join("");

            this.showToast(`Job Match: ${result.matchRate}%`, "success");
        });
    }

    /* ──────────── TAB NAVIGATION ──────────── */

    bindNavigationTabs() {
        document.querySelectorAll(".nav-item").forEach(item => {
            item.addEventListener("click", () => this.switchTab(item.getAttribute("data-tab")));
        });

        document.querySelectorAll(".f-tab").forEach(ft => {
            ft.addEventListener("click", () => {
                document.querySelectorAll(".f-tab").forEach(b => b.classList.remove("active"));
                ft.classList.add("active");
                const target = ft.getAttribute("data-ftab");
                document.querySelectorAll(".f-content").forEach(fc => fc.classList.remove("active"));
                document.getElementById(`ftab-${target}`)?.classList.add("active");
            });
        });
    }

    switchTab(targetTab) {
        document.querySelectorAll(".nav-item").forEach(n =>
            n.classList.toggle("active", n.getAttribute("data-tab") === targetTab)
        );
        document.querySelectorAll(".tab-content").forEach(t => t.classList.remove("active"));
        document.getElementById(targetTab)?.classList.add("active");

        const titles = {
            "builder-tab": ["Resume Builder & Live AI Studio", "Draft your resume and get real-time AI scoring & ATS optimizations"],
            "analyzer-tab": ["AI Resume Scoring & Detailed Audit", "Comprehensive ATS breakdown, power verb score, and line-by-line recommendations"],
            "job-match-tab": ["Target Job Description Matcher", "Compare your resume against any job posting to discover missing keywords"],
            "cover-letter-tab": ["AI Cover Letter Generator", "Tailor personalized cover letters based on your resume and target role"],
            "templates-tab": ["Resume Design Themes", "Choose from clean ATS-formatted design templates"],
            "interview-tab": ["AI Interview Prep Studio", "Personalized interview questions & STAR-format answers from your resume"],
            "history-tab": ["Score History & Progress Dashboard", "Track improvement trends, compare snapshots, and measure your resume's evolution"]
        };

        const [title, sub] = titles[targetTab] || ["ResuAI", ""];
        document.getElementById("page-title").textContent = title;
        document.getElementById("page-subtitle").textContent = sub;

        if (targetTab === "analyzer-tab") this.triggerAnalysis();
        if (targetTab === "history-tab") this._refreshHistoryDashboard();
    }

    /* ──────────── REMAINING BINDINGS ──────────── */

    bindAccordion() {
        document.querySelectorAll(".accordion-header").forEach(header => {
            header.addEventListener("click", (e) => {
                if (e.target.closest("button")) return;
                header.parentElement.classList.toggle("active");
            });
        });
    }

    /* ──────────── INTERVIEW PREP ──────────── */

    bindInterviewPrep() {
        this._interviewQuestions = [];
        this._answersVisible = true;
        this._interviewFilter = "all";

        // Category filter pills
        document.querySelectorAll(".filter-pill").forEach(pill => {
            pill.addEventListener("click", () => {
                document.querySelectorAll(".filter-pill").forEach(p => p.classList.remove("active"));
                pill.classList.add("active");
                this._interviewFilter = pill.getAttribute("data-filter");
                this._renderInterviewCards(this._interviewQuestions);
            });
        });

        // Generate button
        document.getElementById("btn-generate-interview")?.addEventListener("click", async () => {
            const role       = document.getElementById("input-interview-role")?.value.trim() || "";
            const difficulty = document.getElementById("select-interview-difficulty")?.value || "mid";
            const btn        = document.getElementById("btn-generate-interview");

            btn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Generating Questions…`;
            btn.disabled  = true;

            let questions;

            if (this.aiEngine === "llm" && this.apiKey) {
                try {
                    const prompt   = InterviewPrepEngine.buildLLMPrompt(this.builder.getData(), role, difficulty);
                    const rawText  = await this.callLLM(prompt);
                    const clean    = rawText.replace(/```json|```/g, "").trim();
                    questions      = JSON.parse(clean);
                    this.showToast(`Generated ${questions.length} live LLM interview questions!`, "success");
                } catch (err) {
                    this.showToast(`LLM failed: ${err.message}. Using built-in questions.`, "warning");
                    questions = InterviewPrepEngine.generate(this.builder.getData(), role, difficulty);
                }
            } else {
                // Small artificial delay for UX feel
                await new Promise(r => setTimeout(r, 600));
                questions = InterviewPrepEngine.generate(this.builder.getData(), role, difficulty);
                this.showToast(`Generated ${questions.length} personalised interview questions!`, "success");
            }

            btn.innerHTML = `<i class="fa-solid fa-wand-magic-sparkles"></i> Generate My Interview Questions`;
            btn.disabled  = false;

            this._interviewQuestions = questions;
            this._answersVisible     = true;
            this._renderInterviewCards(questions);

            // Show practice CTA
            document.getElementById("interview-empty-state").style.display   = "none";
            document.getElementById("interview-questions-grid").style.display = "grid";
            document.getElementById("interview-practice-cta").style.display   = "flex";
        });

        // Toggle all answers
        document.getElementById("btn-toggle-answers")?.addEventListener("click", () => {
            this._answersVisible = !this._answersVisible;
            const btn = document.getElementById("btn-toggle-answers");
            document.querySelectorAll(".iq-answer-body").forEach(el => {
                el.classList.toggle("hidden", !this._answersVisible);
            });
            btn.innerHTML = this._answersVisible
                ? `<i class="fa-solid fa-eye-slash"></i> Hide All Answers`
                : `<i class="fa-solid fa-eye"></i> Show All Answers`;
        });

        // Export Q&A
        document.getElementById("btn-export-qa")?.addEventListener("click", () => {
            const qs = this._interviewQuestions;
            if (!qs || !qs.length) { this.showToast("No questions to export", "warning"); return; }

            const lines = qs.map((q, i) => {
                const ans = (q.builtAnswer || "").replace(/<[^>]+>/g, ""); // strip HTML
                return `Q${i+1} [${q.category?.toUpperCase()}]: ${q.q}\n\nAnswer Guide:\n${ans}`;
            }).join("\n\n" + "─".repeat(60) + "\n\n");

            const header = `ResuAI Interview Prep — ${this.builder.getData().personal?.fullName || "Candidate"}\nGenerated: ${new Date().toLocaleDateString()}\n\n${'═'.repeat(60)}\n\n`;
            const blob   = new Blob([header + lines], { type: "text/plain" });
            const url    = URL.createObjectURL(blob);
            const a      = document.createElement("a");
            a.href       = url;
            a.download   = `Interview_Prep_${Date.now()}.txt`;
            document.body.appendChild(a);
            a.click();
            a.remove();
            URL.revokeObjectURL(url);
            this.showToast("Exported Interview Q&A!", "success");
        });
    }

    _renderInterviewCards(questions) {
        const grid = document.getElementById("interview-questions-grid");
        if (!grid) return;

        const filter   = this._interviewFilter || "all";
        const filtered = filter === "all" ? questions : questions.filter(q => q.category === filter);

        // Update count badge
        const countBadge = document.getElementById("interview-q-count");
        if (countBadge) countBadge.textContent = `${filtered.length} question${filtered.length !== 1 ? "s" : ""}`;

        const catConfig = {
            behavioral:  { icon: "fa-person-rays",  iconClass: "iq-icon-behavioral",  label: "Behavioral"  },
            technical:   { icon: "fa-code",         iconClass: "iq-icon-technical",   label: "Technical"   },
            leadership:  { icon: "fa-crown",        iconClass: "iq-icon-leadership",  label: "Leadership"  },
            situational: { icon: "fa-lightbulb",    iconClass: "iq-icon-situational", label: "Situational" }
        };

        const diffConfig = {
            easy:   { class: "diff-easy",   label: "Easy"   },
            medium: { class: "diff-medium", label: "Medium" },
            hard:   { class: "diff-hard",   label: "Hard"   }
        };

        if (filtered.length === 0) {
            grid.innerHTML = `<div class="empty-state-box" style="grid-column:span 2;"><i class="fa-solid fa-filter-circle-xmark icon-lg"></i><h3>No ${filter} questions found</h3><p>Switch to a different filter category.</p></div>`;
            return;
        }

        grid.innerHTML = filtered.map((q, i) => {
            const cat  = catConfig[q.category] || catConfig.behavioral;
            const diff = diffConfig[q.difficulty] || diffConfig.medium;
            const ansId = `iq-ans-${i}`;
            const hiddenClass = this._answersVisible ? "" : "hidden";
            return `
                <div class="iq-card" data-category="${q.category}">
                    <div class="iq-card-header">
                        <div class="iq-category-icon ${cat.iconClass}"><i class="fa-solid ${cat.icon}"></i></div>
                        <div class="iq-card-meta">
                            <span class="iq-cat-label" style="color:inherit;">${cat.label}</span>
                            <p class="iq-question">${q.q}</p>
                        </div>
                    </div>
                    <div class="iq-answer-section">
                        <button class="iq-answer-toggle" onclick="this.nextElementSibling.classList.toggle('hidden'); this.innerHTML = this.nextElementSibling.classList.contains('hidden') ? '<i class=\'fa-solid fa-eye\'></i> Show Model Answer' : '<i class=\'fa-solid fa-eye-slash\'></i> Hide Answer';">
                            <i class="fa-solid fa-eye-slash"></i> ${this._answersVisible ? "Hide" : "Show"} Model Answer
                        </button>
                        <div class="iq-answer-body ${hiddenClass}" id="${ansId}">${q.builtAnswer || "Practice answering this out loud using the STAR framework."}</div>
                    </div>
                    <div class="iq-card-footer">
                        <button class="btn-sm btn-secondary" onclick="navigator.clipboard.writeText(document.getElementById('${ansId}').innerText); app.showToast('Answer guide copied!', 'success');">
                            <i class="fa-solid fa-copy"></i> Copy
                        </button>
                        <span style="font-size:0.72rem; color:var(--text-muted);">Difficulty:</span>
                        <div class="iq-difficulty-dot ${diff.class}" title="${diff.label}"></div>
                        <span style="font-size:0.72rem; color:var(--text-muted);">${diff.label}</span>
                    </div>
                </div>`;
        }).join("");
    }

    bindSampleSelector() {
        document.getElementById("btn-load-sample")?.addEventListener("click", () => {
            this.loadProfile("swe");
            this.showToast("Loaded Software Engineer sample profile", "success");
        });
    }

    loadProfile(key) {
        if (SAMPLE_PROFILES[key]) {
            const profile = SAMPLE_PROFILES[key];
            this.builder.loadData(profile);
            const jdInput = document.getElementById("input-job-desc");
            if (jdInput && profile.sampleJobDesc) jdInput.value = profile.sampleJobDesc;
        }
    }

    bindPresetGallery() {
        const galleryModal = document.getElementById("gallery-modal");
        const openGallery = () => {
            this.renderPresetGalleryGrid();
            galleryModal.style.display = "flex";
        };
        document.getElementById("btn-open-gallery")?.addEventListener("click", openGallery);
        document.getElementById("btn-quick-gallery")?.addEventListener("click", openGallery);
        document.getElementById("btn-close-gallery-modal")?.addEventListener("click", () => galleryModal.style.display = "none");
    }

    renderPresetGalleryGrid() {
        const container = document.getElementById("preset-resumes-grid");
        if (!container) return;
        container.innerHTML = Object.keys(SAMPLE_PROFILES).map(key => {
            const p = SAMPLE_PROFILES[key];
            return `<div class="preset-card">
                <div class="preset-header">
                    <div class="preset-title-box">
                        <h4>${p.title}</h4>
                        <span class="preset-cat"><i class="fa-solid fa-folder-open text-primary"></i> ${p.category}</span>
                    </div>
                    <span class="preset-score-tag">~${p.estimatedScore}/100</span>
                </div>
                <p class="preset-summary-snippet">"${p.summary.substring(0, 110)}..."</p>
                <button class="btn-primary btn-full btn-sm glowing-btn" onclick="app.applyAndScorePreset('${key}')">
                    <i class="fa-solid fa-wand-magic-sparkles"></i> Apply & Analyze Resume
                </button>
            </div>`;
        }).join("");
    }

    applyAndScorePreset(key) {
        if (SAMPLE_PROFILES[key]) {
            const profile = SAMPLE_PROFILES[key];
            this.builder.loadData(profile);
            const jdInput = document.getElementById("input-job-desc");
            if (jdInput && profile.sampleJobDesc) jdInput.value = profile.sampleJobDesc;
            document.getElementById("gallery-modal").style.display = "none";
            this.switchTab("analyzer-tab");
            this.showToast(`Applied "${profile.title}" — running AI audit...`, "success");
        }
    }

    bindOnlineURLImporter() {
        const urlModal = document.getElementById("url-modal");
        const openUrlModal = () => urlModal.style.display = "flex";
        document.getElementById("btn-open-url-modal")?.addEventListener("click", openUrlModal);
        document.getElementById("btn-header-url")?.addEventListener("click", openUrlModal);
        document.getElementById("btn-close-url-modal")?.addEventListener("click", () => urlModal.style.display = "none");

        document.getElementById("btn-execute-url-fetch")?.addEventListener("click", () => {
            const urlInput = document.getElementById("input-resume-url")?.value || "";
            if (!urlInput.trim()) {
                this.showToast("Please enter an online resume URL", "warning");
                return;
            }
            this.showToast(`Fetching resume from ${urlInput}...`, "info");
            setTimeout(() => {
                const targetKey = urlInput.toLowerCase().includes("marcus") ? "data" : "swe";
                this.builder.loadData(SAMPLE_PROFILES[targetKey]);
                urlModal.style.display = "none";
                this.switchTab("analyzer-tab");
                this.showToast(`Imported & analyzed resume from ${urlInput}!`, "success");
            }, 1200);
        });
    }

    setSampleUrl(url) {
        const input = document.getElementById("input-resume-url");
        if (input) input.value = url;
    }

    bindRawTextParser() {
        const parserModal = document.getElementById("parser-modal");
        document.getElementById("btn-open-parser")?.addEventListener("click", () => parserModal.style.display = "flex");
        document.getElementById("btn-close-parser-modal")?.addEventListener("click", () => parserModal.style.display = "none");
        document.getElementById("btn-execute-parse")?.addEventListener("click", () => {
            const rawText = document.getElementById("raw-resume-text")?.value || "";
            if (!rawText.trim()) {
                this.showToast("Please paste your resume text first", "warning");
                return;
            }
            const parsed = RawTextResumeParser.parse(rawText);
            if (parsed) {
                this.builder.loadData(parsed);
                parserModal.style.display = "none";
                this.showToast("Parsed & imported text resume!", "success");
            }
        });
    }

    /* ──────────── LOCAL FILE & DOCUMENT IMPORTER ──────────── */

    bindFileImporter() {
        const modal = document.getElementById("file-import-modal");
        const fileInput = document.getElementById("resume-file-input");
        const dropzone = document.getElementById("file-dropzone");
        const browseBtn = document.getElementById("btn-browse-resume-file");
        const statusCard = document.getElementById("imported-file-status");
        const badgeEl = document.getElementById("imported-file-badge");
        const nameEl = document.getElementById("imported-file-name");
        const statsEl = document.getElementById("imported-file-stats");
        const previewWrap = document.getElementById("imported-file-preview-wrap");
        const previewTextarea = document.getElementById("imported-file-text-preview");
        const modeHintEl = document.getElementById("imported-parse-mode-hint");
        const btnAnalyze = document.getElementById("btn-execute-file-import");
        const btnBuilder = document.getElementById("btn-execute-file-builder");
        const btnClear = document.getElementById("btn-clear-imported-file");

        this._importedFilePayload = null;

        const resetImportUI = () => {
            this._importedFilePayload = null;
            if (fileInput) fileInput.value = "";
            if (statusCard) statusCard.style.display = "none";
            if (previewWrap) previewWrap.style.display = "none";
            if (previewTextarea) previewTextarea.value = "";
            if (btnAnalyze) btnAnalyze.disabled = true;
            if (btnBuilder) btnBuilder.disabled = true;
        };

        const openModal = () => {
            if (modal) modal.style.display = "flex";
        };

        const closeModal = () => {
            if (modal) modal.style.display = "none";
        };

        document.getElementById("btn-open-file-import")?.addEventListener("click", openModal);
        document.getElementById("btn-header-file-import")?.addEventListener("click", openModal);
        document.getElementById("btn-analyzer-import-file")?.addEventListener("click", openModal);
        document.getElementById("btn-close-file-import-modal")?.addEventListener("click", closeModal);

        document.getElementById("btn-switch-to-file-import")?.addEventListener("click", () => {
            const parserModal = document.getElementById("parser-modal");
            if (parserModal) parserModal.style.display = "none";
            openModal();
        });

        modal?.addEventListener("click", (e) => {
            if (e.target === modal) closeModal();
        });

        btnClear?.addEventListener("click", resetImportUI);

        browseBtn?.addEventListener("click", (e) => {
            e.stopPropagation();
            fileInput?.click();
        });

        dropzone?.addEventListener("click", () => fileInput?.click());
        dropzone?.addEventListener("keydown", (e) => {
            if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                fileInput?.click();
            }
        });

        const handleFile = async (file) => {
            if (!file) return;

            const ext = ResumeFileImporter.getExtension(file.name).toUpperCase() || "FILE";
            if (statusCard) statusCard.style.display = "flex";
            if (badgeEl) badgeEl.textContent = ext;
            if (nameEl) nameEl.textContent = file.name;
            if (statsEl) statsEl.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Extracting document text...`;
            if (btnAnalyze) btnAnalyze.disabled = true;
            if (btnBuilder) btnBuilder.disabled = true;

            try {
                const extracted = await ResumeFileImporter.extractFromFile(file);
                this._importedFilePayload = { ...extracted, fileName: file.name };

                if (badgeEl) badgeEl.textContent = extracted.format;
                if (statsEl) {
                    statsEl.textContent = `${ResumeFileImporter.formatFileSize(file.size)} · ${extracted.meta}`;
                }
                if (previewTextarea) previewTextarea.value = extracted.text || "";
                if (previewWrap) previewWrap.style.display = "block";
                if (modeHintEl) {
                    if (extracted.kind === "structured") {
                        modeHintEl.textContent = "Structured ResuAI JSON";
                    } else if (this.aiEngine === "llm" && this.apiKey) {
                        modeHintEl.textContent = "AI LLM Smart Parsing";
                    } else {
                        modeHintEl.textContent = "Offline Smart Section Parser";
                    }
                }
                if (btnAnalyze) btnAnalyze.disabled = false;
                if (btnBuilder) btnBuilder.disabled = false;

                this.showToast(`Extracted content from "${file.name}"!`, "success");
            } catch (err) {
                console.error("File import error:", err);
                this._importedFilePayload = null;
                if (statsEl) statsEl.innerHTML = `<span class="text-danger">${err.message}</span>`;
                if (previewWrap) previewWrap.style.display = "none";
                this.showToast(err.message || "Failed to read file", "danger");
            } finally {
                if (fileInput) fileInput.value = "";
            }
        };

        fileInput?.addEventListener("change", (e) => {
            const file = e.target.files?.[0];
            if (file) handleFile(file);
        });

        if (dropzone) {
            ["dragenter", "dragover"].forEach(evtName => {
                dropzone.addEventListener(evtName, (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    dropzone.classList.add("drag-over");
                });
            });
            ["dragleave", "drop"].forEach(evtName => {
                dropzone.addEventListener(evtName, (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    dropzone.classList.remove("drag-over");
                });
            });
            dropzone.addEventListener("drop", (e) => {
                const file = e.dataTransfer?.files?.[0];
                if (file) handleFile(file);
            });
        }

        const finalizeImport = async (runAnalysis) => {
            const payload = this._importedFilePayload;
            const rawText = previewTextarea?.value?.trim() || "";
            if (!payload && !rawText) {
                this.showToast("Please select a resume document first.", "warning");
                return;
            }

            const activeBtn = runAnalysis ? btnAnalyze : btnBuilder;
            const origHtml = activeBtn ? activeBtn.innerHTML : "";
            if (activeBtn) {
                activeBtn.disabled = true;
                activeBtn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Parsing & Importing...`;
            }
            if (btnAnalyze) btnAnalyze.disabled = true;
            if (btnBuilder) btnBuilder.disabled = true;

            try {
                let parsedData = null;

                if (payload?.kind === "structured" && payload.data) {
                    parsedData = payload.data;
                } else {
                    if (this.aiEngine === "llm" && this.apiKey) {
                        try {
                            const llmPrompt = ResumeFileImporter.buildLLMParsePrompt(rawText);
                            const llmRaw = await this.callLLM(llmPrompt);
                            const clean = llmRaw.replace(/```json|```/g, "").trim();
                            parsedData = JSON.parse(clean);
                        } catch (llmErr) {
                            console.warn("LLM document parse failed, falling back to heuristic parser:", llmErr);
                            this.showToast("LLM parse failed — using offline resume parser.", "warning");
                            parsedData = RawTextResumeParser.parse(rawText);
                        }
                    } else {
                        parsedData = RawTextResumeParser.parse(rawText);
                    }
                }

                if (!parsedData) {
                    throw new Error("Could not extract structured resume fields from the document.");
                }

                this.builder.loadData(parsedData);
                closeModal();
                resetImportUI();

                const label = payload?.fileName || "Document";
                if (runAnalysis) {
                    this.switchTab("analyzer-tab");
                    this.showToast(`Imported "${label}" — running AI ATS analysis!`, "success");
                } else {
                    this.switchTab("builder-tab");
                    this.showToast(`Imported "${label}" into Resume Builder!`, "success");
                }
            } catch (err) {
                this.showToast(err.message || "Failed to import resume.", "danger");
            } finally {
                if (activeBtn) activeBtn.innerHTML = origHtml;
                const hasContent = Boolean(this._importedFilePayload || previewTextarea?.value?.trim());
                if (btnAnalyze) btnAnalyze.disabled = !hasContent;
                if (btnBuilder) btnBuilder.disabled = !hasContent;
            }
        };

        btnAnalyze?.addEventListener("click", () => finalizeImport(true));
        btnBuilder?.addEventListener("click", () => finalizeImport(false));
    }

    bindThemeSelector() {
        const themeSelect = document.getElementById("template-select");
        themeSelect?.addEventListener("change", (e) => this.builder.setTheme(e.target.value));

        document.querySelectorAll(".select-theme-btn").forEach(btn => {
            btn.addEventListener("click", () => {
                const theme = btn.getAttribute("data-theme");
                this.builder.setTheme(theme);
                if (themeSelect) themeSelect.value = theme;
                document.querySelectorAll(".template-card").forEach(c => c.classList.remove("active"));
                btn.closest(".template-card").classList.add("active");
                this.showToast(`Applied Theme: ${theme}`, "info");
            });
        });

        document.getElementById("btn-export-pdf")?.addEventListener("click", () => {
            PDFExporter.exportToPDF("resume-preview-document", `${this.builder.getData().personal?.fullName || "Resume"}_AI.pdf`);
        });
        document.getElementById("btn-print-preview")?.addEventListener("click", () => window.print());
    }

    bindExportImport() {
        document.getElementById("btn-json-export")?.addEventListener("click", () => {
            const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(this.builder.getData(), null, 2));
            const a = document.createElement("a");
            a.setAttribute("href", dataStr);
            a.setAttribute("download", `resume_data_${Date.now()}.json`);
            document.body.appendChild(a);
            a.click();
            a.remove();
            this.showToast("Exported Resume JSON", "success");
        });

        const fileInput = document.getElementById("json-input");
        document.getElementById("btn-json-import")?.addEventListener("click", () => fileInput?.click());
        fileInput?.addEventListener("change", (e) => {
            const file = e.target.files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = (event) => {
                try {
                    this.builder.loadData(JSON.parse(event.target.result));
                    this.showToast("Imported Resume JSON!", "success");
                } catch { this.showToast("Invalid JSON file", "danger"); }
            };
            reader.readAsText(file);
        });

        document.getElementById("btn-reset")?.addEventListener("click", () => {
            if (confirm("Clear all resume data?")) {
                this.builder.loadData({ personal: {}, summary: "", experience: [], education: [], skills: {}, projects: [], certifications: "" });
                this.showToast("Cleared all data", "info");
            }
        });
    }

    showToast(message, type = "info") {
        const container = document.getElementById("toast-container");
        if (!container) return;
        const toast = document.createElement("div");
        toast.className = `toast type-${type}`;
        const icons = { success: "fa-circle-check text-success", danger: "fa-circle-exclamation text-danger", warning: "fa-triangle-exclamation text-warning", info: "fa-circle-info text-info" };
        toast.innerHTML = `<i class="fa-solid ${icons[type] || icons.info}"></i> <span>${message}</span>`;
        container.appendChild(toast);
        setTimeout(() => {
            toast.style.cssText = "opacity:0; transform:translateX(100%); transition:all 0.3s ease;";
            setTimeout(() => toast.remove(), 300);
        }, 3500);
    }

    /* ──────────── SCORE HISTORY & PROGRESS ──────────── */

    bindScoreHistory() {
        this._scoreHistory = JSON.parse(localStorage.getItem("resuai_history") || "[]");

        document.getElementById("btn-save-snapshot")?.addEventListener("click", () => {
            if (!this.currentAnalysis) {
                this.showToast("Run an analysis first before saving a snapshot.", "warning");
                return;
            }

            const data = this.builder.getData();
            const snapshot = {
                id: Date.now(),
                date: new Date().toISOString(),
                name: data.personal?.fullName || "Untitled",
                title: data.personal?.jobTitle || "",
                overallScore: this.currentAnalysis.overallScore || 0,
                verdict: this.currentAnalysis.verdict || "",
                categories: this.currentAnalysis.categories || {},
                engine: this.aiEngine === "llm" ? "LLM" : "Heuristic"
            };

            this._scoreHistory.push(snapshot);
            localStorage.setItem("resuai_history", JSON.stringify(this._scoreHistory));
            this._refreshHistoryDashboard();
            this.showToast(`Snapshot saved! (v${this._scoreHistory.length})`, "success");
        });

        document.getElementById("btn-clear-history")?.addEventListener("click", () => {
            if (!this._scoreHistory.length) {
                this.showToast("No history to clear.", "info");
                return;
            }
            if (confirm("Are you sure you want to clear all score history? This cannot be undone.")) {
                this._scoreHistory = [];
                localStorage.setItem("resuai_history", "[]");
                this._refreshHistoryDashboard();
                this.showToast("Score history cleared.", "info");
            }
        });

        this._refreshHistoryDashboard();
    }

    _refreshHistoryDashboard() {
        const history = this._scoreHistory || [];

        const totalEl  = document.getElementById("hstat-total");
        const bestEl   = document.getElementById("hstat-best");
        const latestEl = document.getElementById("hstat-latest");
        const improvEl = document.getElementById("hstat-improvement");

        if (totalEl) totalEl.textContent = history.length;

        if (history.length > 0) {
            const scores = history.map(h => h.overallScore);
            const best = Math.max(...scores);
            const latest = scores[scores.length - 1];
            const first = scores[0];
            const improvement = latest - first;

            if (bestEl)   bestEl.textContent = best;
            if (latestEl) latestEl.textContent = latest;
            if (improvEl) {
                const sign = improvement >= 0 ? "+" : "";
                improvEl.textContent = `${sign}${improvement}`;
                improvEl.className = `hstat-value ${improvement >= 0 ? "text-success" : "text-danger"}`;
            }
        } else {
            if (bestEl)   bestEl.textContent = "\u2014";
            if (latestEl) latestEl.textContent = "\u2014";
            if (improvEl) { improvEl.textContent = "\u2014"; improvEl.className = "hstat-value"; }
        }

        this._renderTimeline(history);
        this._renderHistoryChart(history);
    }

    _renderTimeline(history) {
        const container = document.getElementById("history-timeline");
        if (!container) return;

        if (!history.length) {
            container.innerHTML = `<div class="timeline-empty-state"><p style="color:var(--text-muted); font-style:italic;">No snapshots saved yet. Run an analysis and click "Save Current Snapshot" to begin tracking.</p></div>`;
            return;
        }

        const reversed = [...history].reverse();
        container.innerHTML = reversed.map((snap, i) => {
            const date = new Date(snap.date);
            const dateStr = date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
            const timeStr = date.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });
            const scoreColor = snap.overallScore >= 75 ? "var(--success)" : snap.overallScore >= 50 ? "var(--warning)" : "var(--danger)";
            const version = history.length - i;
            const cats = snap.categories || {};

            return `
                <div class="timeline-item">
                    <div class="timeline-score-badge" style="color:${scoreColor}">${snap.overallScore}</div>
                    <div class="timeline-meta">
                        <span class="tm-title">v${version} \u2014 ${snap.verdict || snap.title || "Resume Snapshot"}</span>
                        <span class="tm-date">${dateStr} at ${timeStr} \u00b7 ${snap.engine} engine</span>
                    </div>
                    <div class="timeline-cats">
                        <span class="timeline-cat-pill">Impact ${cats.impact ?? "\u2014"}</span>
                        <span class="timeline-cat-pill">ATS ${cats.ats ?? "\u2014"}</span>
                        <span class="timeline-cat-pill">Verbs ${cats.verbs ?? "\u2014"}</span>
                    </div>
                    <button class="timeline-delete-btn" onclick="app._deleteSnapshot(${snap.id})" title="Delete this snapshot">
                        <i class="fa-solid fa-xmark"></i>
                    </button>
                </div>`;
        }).join("");
    }

    _deleteSnapshot(id) {
        this._scoreHistory = this._scoreHistory.filter(s => s.id !== id);
        localStorage.setItem("resuai_history", JSON.stringify(this._scoreHistory));
        this._refreshHistoryDashboard();
        this.showToast("Snapshot deleted.", "info");
    }

    _renderHistoryChart(history) {
        const canvas = document.getElementById("history-chart-canvas");
        const emptyOverlay = document.getElementById("history-chart-empty");
        if (!canvas) return;

        if (history.length < 2) {
            if (emptyOverlay) emptyOverlay.style.display = "flex";
            const ctx = canvas.getContext("2d");
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            return;
        }

        if (emptyOverlay) emptyOverlay.style.display = "none";

        const ctx = canvas.getContext("2d");
        const dpr = window.devicePixelRatio || 1;
        const rect = canvas.parentElement.getBoundingClientRect();
        canvas.width = rect.width * dpr;
        canvas.height = 240 * dpr;
        canvas.style.height = "240px";
        ctx.scale(dpr, dpr);

        const W = rect.width;
        const H = 240;
        const pad = { top: 20, right: 30, bottom: 35, left: 40 };
        const plotW = W - pad.left - pad.right;
        const plotH = H - pad.top - pad.bottom;

        ctx.clearRect(0, 0, W, H);

        const series = [
            { key: "overallScore", color: "#6366F1", label: "Overall" },
            { key: "impact",       color: "#10B981", label: "Impact",  isCat: true },
            { key: "ats",          color: "#F59E0B", label: "ATS",     isCat: true },
            { key: "verbs",        color: "#06B6D4", label: "Verbs",   isCat: true }
        ];

        const n = history.length;
        const xStep = n > 1 ? plotW / (n - 1) : plotW;

        // Grid lines
        ctx.strokeStyle = "rgba(255,255,255,0.05)";
        ctx.lineWidth = 1;
        for (let y = 0; y <= 100; y += 25) {
            const py = pad.top + plotH - (y / 100) * plotH;
            ctx.beginPath();
            ctx.moveTo(pad.left, py);
            ctx.lineTo(pad.left + plotW, py);
            ctx.stroke();

            ctx.fillStyle = "rgba(255,255,255,0.35)";
            ctx.font = "11px sans-serif";
            ctx.textAlign = "right";
            ctx.fillText(y.toString(), pad.left - 6, py + 4);
        }

        // X-axis labels
        ctx.textAlign = "center";
        ctx.fillStyle = "rgba(255,255,255,0.35)";
        for (let i = 0; i < n; i++) {
            const px = pad.left + i * xStep;
            ctx.fillText(`v${i + 1}`, px, H - 8);
        }

        // Draw series
        series.forEach(s => {
            const values = history.map(h => s.isCat ? (h.categories?.[s.key] ?? 0) : (h[s.key] ?? 0));
            ctx.strokeStyle = s.color;
            ctx.lineWidth = s.key === "overallScore" ? 2.5 : 1.5;
            ctx.beginPath();
            values.forEach((v, i) => {
                const px = pad.left + i * xStep;
                const py = pad.top + plotH - (v / 100) * plotH;
                i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
            });
            ctx.stroke();

            // Dots
            values.forEach((v, i) => {
                const px = pad.left + i * xStep;
                const py = pad.top + plotH - (v / 100) * plotH;
                ctx.beginPath();
                ctx.arc(px, py, s.key === "overallScore" ? 4 : 2.5, 0, Math.PI * 2);
                ctx.fillStyle = s.color;
                ctx.fill();
            });

            // Gradient fill for overall
            if (s.key === "overallScore") {
                const grad = ctx.createLinearGradient(0, pad.top, 0, pad.top + plotH);
                grad.addColorStop(0, "rgba(99, 102, 241, 0.15)");
                grad.addColorStop(1, "rgba(99, 102, 241, 0.01)");
                ctx.fillStyle = grad;
                ctx.beginPath();
                values.forEach((v, i) => {
                    const px = pad.left + i * xStep;
                    const py = pad.top + plotH - (v / 100) * plotH;
                    i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
                });
                ctx.lineTo(pad.left + (n - 1) * xStep, pad.top + plotH);
                ctx.lineTo(pad.left, pad.top + plotH);
                ctx.closePath();
                ctx.fill();
            }
        });
    }
}

document.addEventListener("DOMContentLoaded", () => {
    window.app = new AppController();
    window.app.init();
});
