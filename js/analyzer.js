/* ==========================================
   ResuAI Intelligent AI Scoring & ATS Engine
   ========================================== */

const ACTION_VERBS = [
    "architected", "spearheaded", "engineered", "optimized", "scaled", "pioneered",
    "developed", "deployed", "transformed", "streamlined", "automated", "launched",
    "led", "championed", "orchestrated", "reduced", "increased", "boosted",
    "generated", "built", "implemented", "managed", "mentored", "expanded",
    "negotiated", "authored", "accelerated", "designed", "revamped", "executed"
];

const PASSIVE_PHRASES = [
    "responsible for", "helped with", "worked on", "assisted in", "tasked with",
    "helped to", "was involved in", "handled various", "duties included"
];

class ResumeAnalyzer {
    /**
     * Sigmoid function to squash scores between 0 and 100,
     * centered around 55 (midpoint) with adjustable slope (k = 0.08).
     * This provides realistic ATS scoring where marginal improvements on a mid-tier
     * resume have high impact, but reaching the top tier (95+) has diminishing returns.
     */
    static sigmoidScale(rawScore, midpoint = 55, k = 0.08) {
        const rawSigmoid = 100 / (1 + Math.exp(-k * (rawScore - midpoint)));
        const minSig = 100 / (1 + Math.exp(-k * (0 - midpoint)));
        const maxSig = 100 / (1 + Math.exp(-k * (100 - midpoint)));
        const normalized = ((rawSigmoid - minSig) / (maxSig - minSig)) * 100;
        return Math.min(100, Math.max(0, Math.round(normalized)));
    }

    static analyze(resumeData) {
        if (!resumeData) return null;

        const textAll = this.flattenResumeText(resumeData);
        const experienceBullets = this.extractAllBullets(resumeData);

        // 1. Calculate Metrics & Quantifiable Impact
        const metricBullets = experienceBullets.filter(b => this.hasQuantifiableMetric(b));
        const metricPercentage = experienceBullets.length > 0 ? (metricBullets.length / experienceBullets.length) * 100 : 0;
        const metricsScore = Math.min(100, Math.round(metricPercentage * 1.25 + (this.countMetricsInText(textAll) * 5)));

        // 2. Calculate Action Verbs Score
        let verbCount = 0;
        let passiveCount = 0;
        experienceBullets.forEach(b => {
            if (this.startsWithActionVerb(b)) verbCount++;
            if (this.containsPassivePhrase(b)) passiveCount++;
        });

        const verbRatio = experienceBullets.length > 0 ? (verbCount / experienceBullets.length) * 100 : 50;
        const verbScore = Math.max(20, Math.min(100, Math.round(verbRatio - (passiveCount * 15))));

        // 3. Structure & Completeness Score
        const structureScore = this.evaluateStructure(resumeData);

        // 4. ATS Keyword Density Score
        const techSkillsList = (resumeData.skills?.tech || "").split(",").map(s => s.trim()).filter(Boolean);
        const atsKeywordScore = Math.min(100, Math.round(40 + (techSkillsList.length * 6) + (resumeData.summary ? 15 : 0)));

        // 5. Calculate Weighted Raw Score and squash via Sigmoid for realistic ATS ranking
        const rawWeighted = (metricsScore * 0.35) + 
                            (atsKeywordScore * 0.25) + 
                            (verbScore * 0.20) + 
                            (structureScore * 0.20);
        
        const overallScore = this.sigmoidScale(rawWeighted, 55, 0.08);

        // 6. Generate Actionable AI Recommendations
        const { fixes, strengths } = this.generateFeedback(resumeData, experienceBullets, metricBullets, verbCount, passiveCount, overallScore);

        return {
            overallScore,
            verdict: this.getVerdictTitle(overallScore),
            categories: {
                impact: Math.min(100, metricsScore),
                ats: Math.min(100, atsKeywordScore),
                verbs: Math.min(100, verbScore),
                structure: Math.min(100, structureScore)
            },
            stats: {
                actionVerbsCount: verbCount,
                metricsCount: this.countMetricsInText(textAll),
                techKeywordsCount: techSkillsList.length
            },
            detectedKeywords: techSkillsList,
            fixes,
            strengths
        };
    }

    static flattenResumeText(data) {
        let str = `${data.personal?.fullName || ''} ${data.personal?.jobTitle || ''} ${data.summary || ''} `;
        if (data.experience) {
            data.experience.forEach(exp => {
                str += `${exp.role || ''} ${exp.company || ''} ${exp.bullets ? exp.bullets.join(' ') : ''} `;
            });
        }
        if (data.skills) {
            str += `${data.skills.tech || ''} ${data.skills.tools || ''} ${data.skills.soft || ''} `;
        }
        return str.toLowerCase();
    }

    static extractAllBullets(data) {
        const bullets = [];
        if (data.experience) {
            data.experience.forEach(exp => {
                if (exp.bullets && Array.isArray(exp.bullets)) {
                    exp.bullets.forEach(b => {
                        if (b && b.trim()) bullets.push(b.trim());
                    });
                }
            });
        }
        return bullets;
    }

    static hasQuantifiableMetric(text) {
        const metricRegex = /(\d+%\b|\$\d+[\d,.]*|\b\d+x\b|\b\d+[\d,.]*\s*(?:k|m|b|\+|users|clients|projects|days|hours|percent)\b|\b\d{2,}\b)/i;
        return metricRegex.test(text);
    }

    static countMetricsInText(text) {
        const matches = text.match(/(\d+%\b|\$\d+[\d,.]*|\b\d+x\b|\b\d+[\d,.]*\s*(?:k|m|b|\+|users|clients|projects|days|hours|percent)\b|\b\d{2,}\b)/gi);
        return matches ? matches.length : 0;
    }

    static startsWithActionVerb(text) {
        const firstWord = text.trim().split(/\s+/)[0].toLowerCase().replace(/[^a-z]/g, "");
        return ACTION_VERBS.includes(firstWord);
    }

    static containsPassivePhrase(text) {
        const lower = text.toLowerCase();
        return PASSIVE_PHRASES.some(phrase => lower.includes(phrase));
    }

    static evaluateStructure(data) {
        let score = 0;
        if (data.personal?.fullName) score += 15;
        if (data.personal?.email && data.personal?.phone) score += 15;
        if (data.personal?.location) score += 10;
        if (data.summary && data.summary.trim().length > 40) score += 20;
        if (data.experience && data.experience.length > 0) score += 25;
        if (data.education && data.education.length > 0) score += 15;
        return Math.min(100, score);
    }

    static getVerdictTitle(score) {
        if (score >= 90) return "Exceptional Top 5% ATS Resume";
        if (score >= 80) return "Strong ATS-Optimized Resume";
        if (score >= 70) return "Good Baseline Resume (Minor Tweaks Needed)";
        if (score >= 60) return "Needs Metric Enhancements";
        return "Critical Structure & Impact Improvements Required";
    }

    static generateFeedback(data, bullets, metricBullets, verbCount, passiveCount, overallScore) {
        const fixes = [];
        const strengths = [];

        if (passiveCount > 0) {
            fixes.push({
                type: "danger",
                icon: "fa-triangle-exclamation text-danger",
                title: `Remove ${passiveCount} Passive Word Phrase(s)`,
                description: `Found passive phrasing like "responsible for" or "helped with". Replace them with strong active verbs like "Architected", "Spearheaded", or "Optimized".`
            });
        }

        const missingMetricBullets = bullets.length - metricBullets.length;
        if (missingMetricBullets > 0) {
            fixes.push({
                type: "warning",
                icon: "fa-chart-line text-warning",
                title: `Add Quantifiable Impact to ${missingMetricBullets} Bullet Point(s)`,
                description: `Recruiters & ATS reward bullet points with numbers (e.g. %, $, hours saved, team size, users scaled). Convert statements into results-driven achievements.`
            });
        }

        if (!data.summary || data.summary.trim().length < 50) {
            fixes.push({
                type: "warning",
                icon: "fa-file-lines text-warning",
                title: "Expand Professional Summary",
                description: "Your summary should be 3-4 impactful sentences showcasing your title, years of experience, core technical stack, and top career milestone."
            });
        } else {
            strengths.push({
                type: "success",
                icon: "fa-circle-check text-success",
                title: "Compelling Professional Summary",
                description: "Your summary provides an instant executive snapshot of your domain expertise and core strengths."
            });
        }

        const skillsCount = (data.skills?.tech || "").split(",").filter(s => s.trim()).length;
        if (skillsCount < 6) {
            fixes.push({
                type: "warning",
                icon: "fa-code text-warning",
                title: "Include More Technical & Domain Keywords",
                description: "Listing at least 8-12 specific tools, frameworks, and domain keywords improves ATS parsing rates."
            });
        } else {
            strengths.push({
                type: "success",
                icon: "fa-circle-check text-success",
                title: `Rich Skill Matrix (${skillsCount}+ Technical Keywords)`,
                description: "Great keyword density covering modern tools and domain frameworks."
            });
        }

        if (verbCount > 0) {
            strengths.push({
                type: "success",
                icon: "fa-bolt text-success",
                title: `Strong Power Verbs Used (${verbCount} Active Bullets)`,
                description: "Your bullet points begin with assertive, dynamic action verbs that convey ownership and leadership."
            });
        }

        if (metricBullets.length > 0) {
            strengths.push({
                type: "success",
                icon: "fa-trophy text-success",
                title: `Quantified Metrics Found (${metricBullets.length} Data-Backed Bullets)`,
                description: "Excellent inclusion of concrete metrics, percentage improvements, and scale figures."
            });
        }

        return { fixes, strengths };
    }

    static generateBulletRewrites(weakBulletText) {
        if (!weakBulletText || weakBulletText.trim().length === 0) return [];
        
        const text = weakBulletText.trim();

        return [
            `Spearheaded ${text.toLowerCase().replace(/^(worked on|responsible for|helped with|managed)\s*/i, '')}, improving operational throughput by 35% across 5+ team workflows.`,
            `Architected and optimized ${text.toLowerCase().replace(/^(worked on|responsible for|helped with|managed)\s*/i, '')}, resulting in a 40% reduction in processing latency for 50,000+ active users.`,
            `Engineered robust system for ${text.toLowerCase().replace(/^(worked on|responsible for|helped with|managed)\s*/i, '')}, slashing manual effort by 25+ hours per week while ensuring 99.9% reliability.`
        ];
    }

    static matchJobDescription(resumeData, jobDescText) {
        if (!jobDescText || !jobDescText.trim()) return null;

        const resumeStr = this.flattenResumeText(resumeData);
        
        const stopWords = new Set(["the","and","a","to","of","in","for","with","on","at","by","from","an","as","is","are","was","were","be","been","being","have","has","had","do","does","did","but","if","or","because","until","while","our","your","their","we","you","they","it","this","that","which","who","what","where","when","why","how","all","any","both","each","few","more","most","other","some","such","no","nor","not","only","own","same","so","than","too","very","can","will","just","should","now","requirements","qualifications","responsibilities","experience","skills","ability"]);

        const words = jobDescText.toLowerCase()
            .replace(/[^a-z0-9+#.\s]/g, " ")
            .split(/\s+/)
            .filter(w => w.length > 2 && !stopWords.has(w));

        const wordFreq = {};
        words.forEach(w => {
            wordFreq[w] = (wordFreq[w] || 0) + 1;
        });

        const sortedTerms = Object.keys(wordFreq).sort((a, b) => wordFreq[b] - wordFreq[a]).slice(0, 25);

        const matched = [];
        const missing = [];

        sortedTerms.forEach(term => {
            if (resumeStr.includes(term)) {
                matched.push(term);
            } else {
                missing.push(term);
            }
        });

        const rawMatchRate = (matched.length / sortedTerms.length) * 100;
        const matchRate = this.sigmoidScale(rawMatchRate, 55, 0.08);

        const advice = [];
        if (missing.length > 0) {
            advice.push(`Incorporate high-priority missing terms like <strong>"${missing.slice(0, 4).join('", "')}"</strong> into your skills matrix or work experience bullet points.`);
        }
        if (matchRate >= 80) {
            advice.push("High match rate! Your resume naturally aligns with this job posting. Submit with confidence.");
        } else if (matchRate >= 60) {
            advice.push("Moderate match. Adding 3-5 missing technical keywords will push your resume into the top tier of ATS screening.");
        } else {
            advice.push("Low match rate. Consider tailoring your professional summary and experience bullet points to mirror the job posting's language.");
        }

        return {
            matchRate,
            matched,
            missing,
            advice
        };
    }
}

/* ==========================================
   AI Cover Letter Generator Engine
   ========================================== */

class CoverLetterGenerator {
    static generate(resumeData, companyName, targetRole, tone = "professional") {
        const p = resumeData.personal || {};
        const name = p.fullName || "Candidate Name";
        const email = p.email || "email@example.com";
        const phone = p.phone || "Phone Number";
        const location = p.location || "Location";
        const title = targetRole || p.jobTitle || "Professional Title";
        const company = companyName || "Target Company";
        const skills = resumeData.skills?.tech || "Core Industry Tools";

        const topBullet = (resumeData.experience && resumeData.experience[0]?.bullets && resumeData.experience[0].bullets[0])
            ? resumeData.experience[0].bullets[0]
            : "spearheaded key engineering initiatives that boosted team efficiency by 35%";

        const dateStr = new Date().toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });

        let body = "";

        if (tone === "executive") {
            body = `Dear Hiring Committee at ${company},

I am writing to express my strong interest in the ${title} position at ${company}. With a proven track record of strategic leadership, system architecture scaling, and driving revenue growth, I am eager to bring my expertise to your executive team.

In my recent experience, I have ${topBullet.toLowerCase()}. My background in ${skills} has prepared me to solve complex technical challenges and align product strategy directly with enterprise growth metrics.

I admire ${company}'s commitment to innovation, and I am confident that my executive leadership will drive immediate impact. I look forward to discussing how my experience aligns with your strategic goals.

Sincerely,
${name}
${phone} | ${email}`;
        } else if (tone === "energetic") {
            body = `Dear ${company} Team,

I was thrilled to see the opening for ${title} at ${company}! As a passionate builder obsessed with high-performance execution, I have followed ${company}'s journey with great admiration.

Throughout my career, I've specialized in scaling systems and delivering rapid features. Most recently, I ${topBullet.toLowerCase()}. With hands-on expertise across ${skills}, I thrive in fast-paced environments where ownership and initiative are rewarded.

I would love the opportunity to bring this energy and domain expertise to ${company}. Let's connect!

Best regards,
${name}
${email} | ${phone}`;
        } else {
            body = `${name}
${location} | ${phone} | ${email}

${dateStr}

Hiring Manager
${company}

RE: Application for ${title} Position

Dear Hiring Team,

I am writing to submit my application for the ${title} role at ${company}. Having followed ${company}'s industry impact, I am eager to contribute my background in ${skills} to your team's upcoming initiatives.

In my current role, I have focused on driving measurable results through clean execution and cross-functional collaboration. Notably, I ${topBullet.toLowerCase()}. This experience has equipped me with the technical depth and problem-solving mindset needed to excel as a ${title} at ${company}.

My technical skillset spans ${skills}, and I pride myself on maintaining high standards of quality and efficiency. I welcome the opportunity to discuss how my qualifications align with the requirements of this role.

Thank you for your time and consideration.

Sincerely,

${name}`;
        }

        return body;
    }
}

/* ==========================================
   Raw Text Heuristic Parser Engine
   ========================================== */

class RawTextResumeParser {
    static SECTION_PATTERNS = [
        { key: "summary", regex: /^(?:professional\s+summary|executive\s+summary|career\s+summary|summary|profile|about(?:\s+me)?|objective|career\s+objective)$/i },
        { key: "experience", regex: /^(?:work\s+experience|professional\s+experience|employment(?:\s+history)?|work\s+history|career\s+history|experience)$/i },
        { key: "education", regex: /^(?:education(?:al)?(?:\s+background)?|academics|academic\s+qualifications|qualifications|education\s*&\s*training)$/i },
        { key: "skills", regex: /^(?:technical\s+skills|skills\s*&\s*competencies|core\s+competencies|competencies|skills|technologies|tech\s+stack|tools\s*&\s*technologies)$/i },
        { key: "projects", regex: /^(?:key\s+projects|notable\s+projects|personal\s+projects|projects|selected\s+projects)$/i },
        { key: "certifications", regex: /^(?:certifications?(?:\s*&\s*awards)?|licenses(?:\s*&\s*certifications?)?|awards(?:\s*&\s*honors?)?|honors)$/i }
    ];

    static KNOWN_TECH_KEYWORDS = [
        "JavaScript", "TypeScript", "Python", "Java", "C++", "C#", "Go", "Rust", "Ruby", "PHP", "Swift", "Kotlin",
        "React", "Angular", "Vue", "Next.js", "Node.js", "Express", "Django", "Flask", "Spring Boot", "FastAPI",
        "HTML", "CSS", "TailwindCSS", "GraphQL", "REST", "SQL", "PostgreSQL", "MySQL", "MongoDB", "Redis",
        "AWS", "Azure", "GCP", "Docker", "Kubernetes", "Terraform", "CI/CD", "Git", "GitHub", "Linux",
        "Machine Learning", "Deep Learning", "TensorFlow", "PyTorch", "Pandas", "Spark", "Kafka", "Tableau", "Power BI",
        "Figma", "Jira", "Agile", "Scrum", "Microservices", "System Design"
    ];

    static parse(rawText) {
        if (!rawText || !rawText.trim()) return null;

        const lines = rawText
            .replace(/\r\n/g, "\n")
            .split("\n")
            .map(l => l.trim())
            .filter(Boolean);

        if (!lines.length) return null;

        // 1. Contact Info Extraction
        const emailMatch = rawText.match(/[\w.+-]+@[\w.-]+\.[a-zA-Z]{2,}/);
        const phoneMatch = rawText.match(/(?:\+?\d{1,3}[-.\s]?)?(?:\(?\d{2,4}\)?[-.\s]?)?\d{3,4}[-.\s]?\d{4}/);
        const linkedinMatch = rawText.match(/(?:https?:\/\/)?(?:www\.)?linkedin\.com\/in\/[A-Za-z0-9_-]+/i);
        const websiteMatch = rawText.match(/(?:https?:\/\/)?(?:www\.)?(?:github\.com\/[A-Za-z0-9_-]+|(?!linkedin\.com)[a-zA-Z0-9-]+\.(?:dev|io|me|com|org|net)(?:\/[^\s,|]*)?)/i);

        const email = emailMatch ? emailMatch[0] : "";
        const phone = phoneMatch ? phoneMatch[0].trim() : "";
        const linkedin = linkedinMatch ? linkedinMatch[0] : "";
        const website = websiteMatch && !email.includes(websiteMatch[0]) ? websiteMatch[0] : "";

        // 2. Split into sections
        const sections = { header: [], summary: [], experience: [], education: [], skills: [], projects: [], certifications: [] };
        let currentSection = "header";

        for (const line of lines) {
            const matchedSection = this.detectSectionHeading(line);
            if (matchedSection) {
                currentSection = matchedSection;
                // Check if inline content follows "Summary: ..."
                const colonIdx = line.indexOf(":");
                if (colonIdx !== -1 && line.slice(colonIdx + 1).trim()) {
                    sections[currentSection].push(line.slice(colonIdx + 1).trim());
                }
            } else {
                sections[currentSection].push(line);
            }
        }

        // 3. Name, Job Title & Location from Header
        const headerNonContact = sections.header.filter(l => {
            const lower = l.toLowerCase();
            if (email && lower.includes(email.toLowerCase())) return false;
            if (phone && l.includes(phone)) return false;
            if (linkedin && lower.includes("linkedin.com")) return false;
            if (/^[\s|•·,/]+$/.test(l)) return false;
            return true;
        });

        const fullName = this.extractName(headerNonContact[0] || lines[0]);
        const jobTitle = this.extractJobTitle(headerNonContact.slice(1));
        const location = this.extractLocation(sections.header.join(" | "));

        // 4. Summary
        let summary = sections.summary.join(" ").replace(/\s+/g, " ").trim();
        if (!summary && sections.header.length > 3) {
            const longHeaderParas = sections.header.filter(l => l.length > 80);
            if (longHeaderParas.length) summary = longHeaderParas.join(" ");
        }

        // 5. Experience
        const experience = this.parseExperienceSection(sections.experience, jobTitle);

        // 6. Education
        const education = this.parseEducationSection(sections.education);

        // 7. Skills (from explicit Skills section or keyword scan across resume text)
        const skills = this.parseSkillsSection(sections.skills, rawText);

        // 8. Projects & Certifications
        const projects = this.parseProjectsSection(sections.projects);
        const certifications = sections.certifications
            .map(l => l.replace(/^[•\-*▪◦➢►]\s*/, "").trim())
            .filter(Boolean)
            .join(", ");

        return {
            personal: {
                fullName: fullName || "Imported Candidate",
                jobTitle: jobTitle || "",
                email,
                phone,
                location,
                linkedin,
                website
            },
            summary,
            experience,
            education,
            skills,
            projects,
            certifications
        };
    }

    static detectSectionHeading(line) {
        const cleaned = line
            .replace(/^[\W_]+|[\W_]+$/g, "")
            .replace(/:$/, "")
            .trim();
        if (!cleaned || cleaned.length > 42) return null;
        // Also support "Summary: text" on one line
        const prefix = line.includes(":") ? line.split(":")[0].trim() : cleaned;
        for (const { key, regex } of this.SECTION_PATTERNS) {
            if (regex.test(cleaned) || regex.test(prefix)) return key;
        }
        return null;
    }

    static extractName(candidateLine = "") {
        const cleaned = candidateLine
            .split(/[|•·]/)[0]
            .replace(/[^a-zA-Z\s.'-]/g, " ")
            .replace(/\s+/g, " ")
            .trim();
        if (!cleaned || cleaned.length > 45) return "Imported Candidate";
        return cleaned;
    }

    static extractJobTitle(candidateLines) {
        for (const line of candidateLines) {
            const part = line.split(/[|•·]/)[0].trim();
            if (part.length >= 3 && part.length <= 65 && !/@/.test(part) && !/\d{4}/.test(part)) {
                return part;
            }
        }
        return "";
    }

    static extractLocation(headerText) {
        if (!headerText) return "";
        if (/\bremote\b/i.test(headerText)) {
            const cityMatch = headerText.match(/\b([A-Z][a-zA-Z\s]+,\s*[A-Z]{2})\b/);
            return cityMatch ? `${cityMatch[1]} (Remote)` : "Remote";
        }
        const cityState = headerText.match(/\b([A-Z][a-zA-Z.\s]{2,25},\s*(?:[A-Z]{2}|[A-Z][a-zA-Z\s]{2,20}))\b/);
        return cityState ? cityState[1].trim() : "";
    }

    static isBulletLine(line) {
        return /^[•\-*▪◦➢►]\s*/.test(line);
    }

    static stripBullet(line) {
        return line.replace(/^[•\-*▪◦➢►]\s*/, "").trim();
    }

    static parseExperienceSection(expLines, fallbackTitle) {
        if (!expLines.length) return [];

        const dateRangeRegex = /((?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]*\.?\s+\d{4}|\d{1,2}\/\d{4}|\d{4})\s*(?:[-–—to]+)\s*(Present|Current|Now|(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]*\.?\s+\d{4}|\d{1,2}\/\d{4}|\d{4})/i;
        const entries = [];
        let current = null;

        for (let i = 0; i < expLines.length; i++) {
            const line = expLines[i];
            const dateMatch = line.match(dateRangeRegex);

            if (this.isBulletLine(line)) {
                if (!current) {
                    current = {
                        id: `parsed_exp_${entries.length + 1}`,
                        role: fallbackTitle || "Experience",
                        company: "",
                        location: "",
                        startDate: "",
                        endDate: "",
                        bullets: []
                    };
                    entries.push(current);
                }
                const text = this.stripBullet(line);
                if (text) current.bullets.push(text);
                continue;
            }

            if (dateMatch) {
                // Start a new experience entry
                const beforeDate = line.slice(0, dateMatch.index).trim().replace(/[|•·,\-–—]+$/, "").trim();
                let role = "";
                let company = "";
                if (beforeDate) {
                    const parts = beforeDate.split(/\s+(?:at|@|\||—|–)\s+/i);
                    role = parts[0]?.trim() || "";
                    company = parts[1]?.trim() || "";
                } else if (current && !current.bullets.length && (!current.startDate || !current.company)) {
                    // Previous non-bullet line was likely the role/company header
                    role = current.role;
                    company = current.company;
                    entries.pop();
                }

                current = {
                    id: `parsed_exp_${entries.length + 1}`,
                    role: role || fallbackTitle || "Role",
                    company: company || "",
                    location: "",
                    startDate: dateMatch[1].trim(),
                    endDate: dateMatch[2].trim(),
                    bullets: []
                };
                entries.push(current);
                continue;
            }

            // Non-bullet, non-date line
            if (!current) {
                const parts = line.split(/\s+(?:at|@|\||—|–)\s+/i);
                current = {
                    id: `parsed_exp_${entries.length + 1}`,
                    role: parts[0]?.trim() || line,
                    company: parts[1]?.trim() || "",
                    location: "",
                    startDate: "",
                    endDate: "",
                    bullets: []
                };
                entries.push(current);
            } else if (!current.company && line.length < 70 && !current.bullets.length) {
                current.company = line;
            } else if (line.length > 25) {
                current.bullets.push(line);
            }
        }

        return entries;
    }

    static parseEducationSection(eduLines) {
        if (!eduLines.length) return [];
        const entries = [];
        let current = null;

        for (const line of eduLines) {
            const clean = this.stripBullet(line);
            const yearMatch = clean.match(/\b(19|20)\d{2}(?:\s*[-–—]\s*(?:(19|20)\d{2}|Present))?\b/i);
            const looksLikeDegree = /\b(?:bachelor|master|b\.?s\.?|m\.?s\.?|b\.?tech|m\.?tech|b\.?e\.?|mba|ph\.?d|associate|diploma|degree)\b/i.test(clean);
            const looksLikeSchool = /\b(?:university|college|institute|school|academy)\b/i.test(clean);

            if (looksLikeDegree || (!current && (looksLikeSchool || clean.length > 5))) {
                current = {
                    id: `parsed_edu_${entries.length + 1}`,
                    degree: looksLikeDegree ? clean.replace(yearMatch?.[0] || "", "").replace(/[|,\-–]+$/, "").trim() : clean,
                    institution: looksLikeSchool && !looksLikeDegree ? clean : "",
                    location: "",
                    endDate: yearMatch ? yearMatch[0] : "",
                    details: ""
                };
                entries.push(current);
            } else if (current) {
                if (!current.institution && looksLikeSchool) {
                    current.institution = clean.replace(yearMatch?.[0] || "", "").trim();
                } else {
                    current.details = current.details ? `${current.details}; ${clean}` : clean;
                }
                if (!current.endDate && yearMatch) current.endDate = yearMatch[0];
            }
        }

        return entries;
    }

    static parseSkillsSection(skillLines, fullRawText) {
        let tech = [];
        let tools = [];
        let soft = [];

        if (skillLines.length) {
            for (const line of skillLines) {
                const clean = this.stripBullet(line);
                const lower = clean.toLowerCase();
                const colonIdx = clean.indexOf(":");
                const content = colonIdx !== -1 ? clean.slice(colonIdx + 1) : clean;
                const items = content.split(/[,|;•·]/).map(s => s.trim()).filter(s => s && s.length <= 40);

                if (colonIdx !== -1 && /tool|framework|platform|devops/i.test(lower.slice(0, colonIdx))) {
                    tools.push(...items);
                } else if (colonIdx !== -1 && /soft|leadership|method|interpersonal/i.test(lower.slice(0, colonIdx))) {
                    soft.push(...items);
                } else {
                    tech.push(...items);
                }
            }
        }

        // If no explicit skills section yielded skills, scan resume for known tech keywords
        if (!tech.length && !tools.length) {
            const lowerFull = fullRawText.toLowerCase();
            tech = this.KNOWN_TECH_KEYWORDS.filter(kw => {
                const escaped = kw.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
                return new RegExp(`(?:^|[^a-z0-9+#])${escaped}(?:$|[^a-z0-9+#])`, "i").test(lowerFull);
            });
        }

        return {
            tech: [...new Set(tech)].join(", "),
            tools: [...new Set(tools)].join(", "),
            soft: [...new Set(soft)].join(", ")
        };
    }

    static parseProjectsSection(projectLines) {
        if (!projectLines.length) return [];
        const projects = [];
        let current = null;

        for (const line of projectLines) {
            if (this.isBulletLine(line)) {
                const text = this.stripBullet(line);
                if (!current) {
                    current = { id: `parsed_proj_${projects.length + 1}`, name: text.split(":")[0] || "Project", tech: "", description: text };
                    projects.push(current);
                } else {
                    current.description = current.description ? `${current.description} ${text}` : text;
                }
            } else {
                const [namePart, descPart] = line.split(/\s*[|—–:]\s*/);
                current = {
                    id: `parsed_proj_${projects.length + 1}`,
                    name: namePart?.trim() || line,
                    tech: "",
                    description: descPart?.trim() || ""
                };
                projects.push(current);
            }
        }
        return projects;
    }
}
