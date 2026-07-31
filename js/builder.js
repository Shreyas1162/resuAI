/* ==========================================
   ResuAI Form Builder & Live Preview Controller
   ========================================== */

class ResumeBuilder {
    constructor() {
        this.data = {
            personal: {
                fullName: "",
                jobTitle: "",
                email: "",
                phone: "",
                location: "",
                linkedin: "",
                website: ""
            },
            summary: "",
            experience: [],
            education: [],
            skills: { tech: "", tools: "", soft: "" },
            projects: [],
            certifications: ""
        };
        this.currentTheme = "modern-dark";
    }

    init() {
        this.bindPersonalInputs();
        this.bindAddButtons();
        this.renderExperienceList();
        this.renderEducationList();
        this.renderProjectList();
        this.updateLivePreview();
    }

    loadData(newData) {
        this.data = JSON.parse(JSON.stringify(newData));
        
        // Populate Personal Form
        document.getElementById("input-fullname").value = this.data.personal?.fullName || "";
        document.getElementById("input-jobtitle").value = this.data.personal?.jobTitle || "";
        document.getElementById("input-email").value = this.data.personal?.email || "";
        document.getElementById("input-phone").value = this.data.personal?.phone || "";
        document.getElementById("input-location").value = this.data.personal?.location || "";
        document.getElementById("input-linkedin").value = this.data.personal?.linkedin || "";
        document.getElementById("input-website").value = this.data.personal?.website || "";

        // Summary
        document.getElementById("input-summary").value = this.data.summary || "";

        // Skills
        document.getElementById("input-skills-tech").value = this.data.skills?.tech || "";
        document.getElementById("input-skills-tools").value = this.data.skills?.tools || "";
        document.getElementById("input-skills-soft").value = this.data.skills?.soft || "";

        // Certifications
        const certInput = document.getElementById("input-certifications");
        if (certInput) certInput.value = this.data.certifications || "";

        // Render Lists
        this.renderExperienceList();
        this.renderEducationList();
        this.renderProjectList();
        
        this.updateLivePreview();
    }

    getData() {
        return this.data;
    }

    bindPersonalInputs() {
        const personalFields = ["fullname", "jobtitle", "email", "phone", "location", "linkedin", "website"];
        personalFields.forEach(field => {
            const input = document.getElementById(`input-${field}`);
            if (input) {
                input.addEventListener("input", (e) => {
                    const keyMap = {
                        fullname: "fullName",
                        jobtitle: "jobTitle",
                        email: "email",
                        phone: "phone",
                        location: "location",
                        linkedin: "linkedin",
                        website: "website"
                    };
                    this.data.personal[keyMap[field]] = e.target.value;
                    this.updateLivePreview();
                });
            }
        });

        // Summary input
        const summaryInput = document.getElementById("input-summary");
        if (summaryInput) {
            summaryInput.addEventListener("input", (e) => {
                this.data.summary = e.target.value;
                this.updateLivePreview();
            });
        }

        // Skills inputs
        ["tech", "tools", "soft"].forEach(sKey => {
            const sInput = document.getElementById(`input-skills-${sKey}`);
            if (sInput) {
                sInput.addEventListener("input", (e) => {
                    this.data.skills[sKey] = e.target.value;
                    this.updateLivePreview();
                });
            }
        });

        // Certifications input
        const certInput = document.getElementById("input-certifications");
        if (certInput) {
            certInput.addEventListener("input", (e) => {
                this.data.certifications = e.target.value;
                this.updateLivePreview();
            });
        }
    }

    bindAddButtons() {
        document.getElementById("btn-add-experience")?.addEventListener("click", () => {
            this.data.experience.push({
                id: "exp_" + Date.now(),
                role: "Software Engineer",
                company: "Company Name",
                location: "City, State",
                startDate: "2022-01",
                endDate: "Present",
                isCurrent: true,
                bullets: ["Achieved 30% latency reduction by implementing cache layer."]
            });
            this.renderExperienceList();
            this.updateLivePreview();
        });

        document.getElementById("btn-add-education")?.addEventListener("click", () => {
            this.data.education.push({
                id: "edu_" + Date.now(),
                degree: "Bachelor of Science in Computer Science",
                institution: "University Name",
                location: "City, State",
                startDate: "2018-08",
                endDate: "2022-05",
                details: "Honors graduate."
            });
            this.renderEducationList();
            this.updateLivePreview();
        });

        document.getElementById("btn-add-project")?.addEventListener("click", () => {
            this.data.projects.push({
                id: "proj_" + Date.now(),
                name: "Project Name",
                tech: "React, Node.js",
                link: "github.com/username/project",
                description: "Built scalable feature serving X users."
            });
            this.renderProjectList();
            this.updateLivePreview();
        });
    }

    /* Helper: Real-Time Bullet Point Quality Evaluator */
    getBulletBadgeHTML(bulletText) {
        if (!bulletText || !bulletText.trim()) return '';
        
        const hasMetric = ResumeAnalyzer.hasQuantifiableMetric(bulletText);
        const hasActionVerb = ResumeAnalyzer.startsWithActionVerb(bulletText);
        const hasPassive = ResumeAnalyzer.containsPassivePhrase(bulletText);

        if (hasPassive) {
            return `<span class="score-badge score-warning" title="Contains passive language"><i class="fa-solid fa-triangle-exclamation"></i> Passive</span>`;
        }
        if (hasActionVerb && hasMetric) {
            return `<span class="score-badge score-good" title="High impact metric & action verb"><i class="fa-solid fa-circle-check"></i> High Impact</span>`;
        }
        if (hasActionVerb) {
            return `<span class="score-badge score-warning" title="Action verb found; add numbers/metrics"><i class="fa-solid fa-plus"></i> Add Metric</span>`;
        }
        return `<span class="score-badge score-warning" title="Start with an action verb"><i class="fa-solid fa-bolt"></i> Needs Verb</span>`;
    }

    /* Experience Rendering & Handling */
    renderExperienceList() {
        const container = document.getElementById("experience-list");
        if (!container) return;
        container.innerHTML = "";

        this.data.experience.forEach((exp, idx) => {
            const card = document.createElement("div");
            card.className = "dynamic-item-card";
            card.innerHTML = `
                <div class="card-header-actions">
                    <span class="item-index-badge">Experience #${idx + 1}</span>
                    <button class="btn-icon danger btn-sm" onclick="builder.removeExperience(${idx})" title="Remove"><i class="fa-solid fa-trash-can"></i></button>
                </div>
                <div class="form-grid">
                    <div class="form-group">
                        <label>Job Role / Title</label>
                        <input type="text" value="${exp.role || ''}" oninput="builder.updateExpField(${idx}, 'role', this.value)">
                    </div>
                    <div class="form-group">
                        <label>Company Name</label>
                        <input type="text" value="${exp.company || ''}" oninput="builder.updateExpField(${idx}, 'company', this.value)">
                    </div>
                    <div class="form-group">
                        <label>Start Date</label>
                        <input type="text" value="${exp.startDate || ''}" placeholder="e.g. 2021-03" oninput="builder.updateExpField(${idx}, 'startDate', this.value)">
                    </div>
                    <div class="form-group">
                        <label>End Date</label>
                        <input type="text" value="${exp.endDate || ''}" placeholder="e.g. Present" oninput="builder.updateExpField(${idx}, 'endDate', this.value)">
                    </div>
                </div>
                <div class="form-group margin-top">
                    <label>Bullet Points (Quantifiable Achievements)</label>

                    <div id="exp-bullets-${idx}">
                        ${(exp.bullets || []).map((b, bIdx) => `
                            <div class="bullet-input-wrapper">
                                <input type="text" value="${b.replace(/"/g, '&quot;')}" oninput="builder.updateExpBullet(${idx}, ${bIdx}, this.value)">
                                ${this.getBulletBadgeHTML(b)}
                                <button class="btn-icon btn-sm" title="AI Rewrite Bullet" onclick="app.openBulletRewriterModal(${idx}, ${bIdx})"><i class="fa-solid fa-wand-magic-sparkles text-primary"></i></button>
                                <button class="btn-icon danger btn-sm" onclick="builder.removeExpBullet(${idx}, ${bIdx})"><i class="fa-solid fa-xmark"></i></button>
                            </div>
                        `).join('')}
                    </div>
                    <button class="btn-text" onclick="builder.addExpBullet(${idx})"><i class="fa-solid fa-plus"></i> Add Bullet Point</button>
                </div>
            `;
            container.appendChild(card);
        });
    }

    updateExpField(idx, field, val) {
        if (this.data.experience[idx]) {
            this.data.experience[idx][field] = val;
            this.updateLivePreview();
        }
    }

    updateExpBullet(expIdx, bIdx, val) {
        if (this.data.experience[expIdx] && this.data.experience[expIdx].bullets) {
            this.data.experience[expIdx].bullets[bIdx] = val;
            this.renderExperienceList();
            this.updateLivePreview();
        }
    }

    addExpBullet(expIdx) {
        if (this.data.experience[expIdx]) {
            if (!this.data.experience[expIdx].bullets) this.data.experience[expIdx].bullets = [];
            this.data.experience[expIdx].bullets.push("Spearheaded feature rollout, increasing user metric by 20%.");
            this.renderExperienceList();
            this.updateLivePreview();
        }
    }

    removeExpBullet(expIdx, bIdx) {
        if (this.data.experience[expIdx] && this.data.experience[expIdx].bullets) {
            this.data.experience[expIdx].bullets.splice(bIdx, 1);
            this.renderExperienceList();
            this.updateLivePreview();
        }
    }

    removeExperience(idx) {
        this.data.experience.splice(idx, 1);
        this.renderExperienceList();
        this.updateLivePreview();
    }

    /* Education Rendering & Handling */
    renderEducationList() {
        const container = document.getElementById("education-list");
        if (!container) return;
        container.innerHTML = "";

        this.data.education.forEach((edu, idx) => {
            const card = document.createElement("div");
            card.className = "dynamic-item-card";
            card.innerHTML = `
                <div class="card-header-actions">
                    <span class="item-index-badge">Education #${idx + 1}</span>
                    <button class="btn-icon danger btn-sm" onclick="builder.removeEducation(${idx})"><i class="fa-solid fa-trash-can"></i></button>
                </div>
                <div class="form-grid">
                    <div class="form-group span-2">
                        <label>Degree / Qualification</label>
                        <input type="text" value="${edu.degree || ''}" oninput="builder.updateEduField(${idx}, 'degree', this.value)">
                    </div>
                    <div class="form-group">
                        <label>Institution / University</label>
                        <input type="text" value="${edu.institution || ''}" oninput="builder.updateEduField(${idx}, 'institution', this.value)">
                    </div>
                    <div class="form-group">
                        <label>Graduation Year / Dates</label>
                        <input type="text" value="${edu.endDate || ''}" placeholder="2022" oninput="builder.updateEduField(${idx}, 'endDate', this.value)">
                    </div>
                </div>
            `;
            container.appendChild(card);
        });
    }

    updateEduField(idx, field, val) {
        if (this.data.education[idx]) {
            this.data.education[idx][field] = val;
            this.updateLivePreview();
        }
    }

    removeEducation(idx) {
        this.data.education.splice(idx, 1);
        this.renderEducationList();
        this.updateLivePreview();
    }

    /* Project Rendering & Handling */
    renderProjectList() {
        const container = document.getElementById("project-list");
        if (!container) return;
        container.innerHTML = "";

        this.data.projects.forEach((proj, idx) => {
            const card = document.createElement("div");
            card.className = "dynamic-item-card";
            card.innerHTML = `
                <div class="card-header-actions">
                    <span class="item-index-badge">Project #${idx + 1}</span>
                    <button class="btn-icon danger btn-sm" onclick="builder.removeProject(${idx})"><i class="fa-solid fa-trash-can"></i></button>
                </div>
                <div class="form-grid">
                    <div class="form-group">
                        <label>Project Title</label>
                        <input type="text" value="${proj.name || ''}" oninput="builder.updateProjField(${idx}, 'name', this.value)">
                    </div>
                    <div class="form-group">
                        <label>Technologies Used</label>
                        <input type="text" value="${proj.tech || ''}" oninput="builder.updateProjField(${idx}, 'tech', this.value)">
                    </div>
                    <div class="form-group span-2">
                        <label>Short Description</label>
                        <input type="text" value="${proj.description || ''}" oninput="builder.updateProjField(${idx}, 'description', this.value)">
                    </div>
                </div>
            `;
            container.appendChild(card);
        });
    }

    updateProjField(idx, field, val) {
        if (this.data.projects[idx]) {
            this.data.projects[idx][field] = val;
            this.updateLivePreview();
        }
    }

    removeProject(idx) {
        this.data.projects.splice(idx, 1);
        this.renderProjectList();
        this.updateLivePreview();
    }

    setTheme(themeName) {
        this.currentTheme = themeName;
        const doc = document.getElementById("resume-preview-document");
        if (doc) {
            doc.className = `resume-document theme-${themeName}`;
        }
    }

    /* Render Live Resume Document & Calculate Page Budget */
    updateLivePreview() {
        const doc = document.getElementById("resume-preview-document");
        if (!doc) return;

        const p = this.data.personal || {};
        
        let html = `
            <div class="res-header">
                <h1>${p.fullName || 'Your Name'}</h1>
                <div class="res-title">${p.jobTitle || 'Professional Title'}</div>
                <div class="res-contact">
                    ${p.email ? `<span><i class="fa-solid fa-envelope"></i> ${p.email}</span>` : ''}
                    ${p.phone ? `<span><i class="fa-solid fa-phone"></i> ${p.phone}</span>` : ''}
                    ${p.location ? `<span><i class="fa-solid fa-location-dot"></i> ${p.location}</span>` : ''}
                    ${p.linkedin ? `<span><i class="fa-brands fa-linkedin"></i> ${p.linkedin}</span>` : ''}
                    ${p.website ? `<span><i class="fa-solid fa-globe"></i> ${p.website}</span>` : ''}
                </div>
            </div>
        `;

        // Summary
        if (this.data.summary) {
            html += `
                <div class="res-section">
                    <div class="res-section-title"><i class="fa-solid fa-user"></i> Professional Summary</div>
                    <p class="res-summary-text">${this.data.summary}</p>
                </div>
            `;
        }

        // Work Experience
        if (this.data.experience && this.data.experience.length > 0) {
            html += `
                <div class="res-section">
                    <div class="res-section-title"><i class="fa-solid fa-briefcase"></i> Work Experience</div>
                    ${this.data.experience.map(exp => `
                        <div class="res-entry">
                            <div class="res-entry-head">
                                <span class="res-entry-title">${exp.role || ''}</span>
                                <span class="res-entry-date">${exp.startDate || ''} – ${exp.endDate || ''}</span>
                            </div>
                            <div class="res-entry-subtitle">${exp.company || ''} ${exp.location ? `• ${exp.location}` : ''}</div>
                            ${exp.bullets && exp.bullets.length > 0 ? `
                                <ul class="res-bullets">
                                    ${exp.bullets.map(b => `<li>${b}</li>`).join('')}
                                </ul>
                            ` : ''}
                        </div>
                    `).join('')}
                </div>
            `;
        }

        // Skills Matrix
        if (this.data.skills && (this.data.skills.tech || this.data.skills.tools || this.data.skills.soft)) {
            const techList = (this.data.skills.tech || "").split(",").map(s => s.trim()).filter(Boolean);
            const toolsList = (this.data.skills.tools || "").split(",").map(s => s.trim()).filter(Boolean);
            
            html += `
                <div class="res-section">
                    <div class="res-section-title"><i class="fa-solid fa-code"></i> Skills & Technical Competencies</div>
                    ${techList.length > 0 ? `
                        <div class="res-skills-tags">
                            ${techList.map(s => `<span class="res-skill-pill">${s}</span>`).join('')}
                        </div>
                    ` : ''}
                    ${toolsList.length > 0 ? `
                        <div class="res-skills-tags" style="margin-top: 0.4rem;">
                            ${toolsList.map(s => `<span class="res-skill-pill" style="background:#eef2ff; color:#3730a3;">${s}</span>`).join('')}
                        </div>
                    ` : ''}
                </div>
            `;
        }

        // Education
        if (this.data.education && this.data.education.length > 0) {
            html += `
                <div class="res-section">
                    <div class="res-section-title"><i class="fa-solid fa-graduation-cap"></i> Education</div>
                    ${this.data.education.map(edu => `
                        <div class="res-entry">
                            <div class="res-entry-head">
                                <span class="res-entry-title">${edu.degree || ''}</span>
                                <span class="res-entry-date">${edu.endDate || ''}</span>
                            </div>
                            <div class="res-entry-subtitle">${edu.institution || ''}</div>
                            ${edu.details ? `<p style="font-size:0.83rem; color:#4b5563; margin-top:2px;">${edu.details}</p>` : ''}
                        </div>
                    `).join('')}
                </div>
            `;
        }

        // Certifications
        if (this.data.certifications && this.data.certifications.trim()) {
            const certList = this.data.certifications.split(",").map(c => c.trim()).filter(Boolean);
            html += `
                <div class="res-section">
                    <div class="res-section-title"><i class="fa-solid fa-certificate"></i> Certifications & Honors</div>
                    <ul class="res-bullets">
                        ${certList.map(c => `<li><strong>${c}</strong></li>`).join('')}
                    </ul>
                </div>
            `;
        }

        // Key Projects
        if (this.data.projects && this.data.projects.length > 0) {
            html += `
                <div class="res-section">
                    <div class="res-section-title"><i class="fa-solid fa-diagram-project"></i> Key Projects</div>
                    ${this.data.projects.map(proj => `
                        <div class="res-entry">
                            <div class="res-entry-head">
                                <span class="res-entry-title">${proj.name || ''}</span>
                                <span class="res-entry-subtitle">${proj.tech || ''}</span>
                            </div>
                            <p style="font-size:0.85rem; color:#374151;">${proj.description || ''}</p>
                        </div>
                    `).join('')}
                </div>
            `;
        }

        doc.innerHTML = html;

        // Update Page Budget Badge (height calculation)
        setTimeout(() => {
            const badge = document.getElementById("page-budget-badge");
            if (badge && doc) {
                const scrollHeight = doc.scrollHeight;
                if (scrollHeight <= 920) {
                    badge.className = "score-badge score-good";
                    badge.innerHTML = `<i class="fa-solid fa-file-lines"></i> 1 Page (Optimal)`;
                } else if (scrollHeight <= 1800) {
                    badge.className = "score-badge score-warning";
                    badge.innerHTML = `<i class="fa-solid fa-copy"></i> 2 Pages`;
                } else {
                    badge.className = "score-badge score-warning";
                    badge.innerHTML = `<i class="fa-solid fa-triangle-exclamation"></i> 3+ Pages (Too Long)`;
                }
            }
        }, 100);

        // Trigger AI Analysis Sync
        if (window.app) {
            window.app.triggerAnalysis();
        }

        // Auto-save data
        localStorage.setItem("resuai_builder_data", JSON.stringify(this.data));
    }
}
