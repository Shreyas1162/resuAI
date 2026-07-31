/* ==========================================
   ResuAI Interview Prep Engine
   Generates personalized questions + STAR answers
   from resume data — heuristic + LLM hybrid
   ========================================== */

const INTERVIEW_BANK = {
    behavioral: [
        {
            q: "Tell me about a time you led a project under a tight deadline. What was the outcome?",
            star: {
                S: "Describe the project scope, team size, and the deadline pressure.",
                T: "Your specific role: were you the lead, contributor, or decision-maker?",
                A: "Steps you took — how you prioritised, delegated, and unblocked the team.",
                R: "Quantify the result: delivered on time? Percentage efficiency gain? Team impact?"
            },
            difficulty: "medium",
            category: "behavioral"
        },
        {
            q: "Describe a situation where you disagreed with a colleague or manager. How did you handle it?",
            star: {
                S: "What was the disagreement about and who was involved?",
                T: "What was your stake in the decision?",
                A: "How did you communicate your perspective respectfully and constructively?",
                R: "What was the resolution and what did you learn?"
            },
            difficulty: "medium",
            category: "behavioral"
        },
        {
            q: "Give an example of a time you failed at something important. What did you do next?",
            star: {
                S: "What was the project or goal that didn't go as planned?",
                T: "What were you personally responsible for?",
                A: "How did you diagnose the failure and pivot?",
                R: "What was the eventual outcome and what lasting lesson did you take?"
            },
            difficulty: "hard",
            category: "behavioral"
        },
        {
            q: "Tell me about your most impactful professional achievement so far.",
            star: {
                S: "Context: what was the challenge or opportunity?",
                T: "Why were YOU the person driving this?",
                A: "What specific actions did you take? Tools, techniques, leadership?",
                R: "Hard metrics — %, $, users, time saved, revenue impact."
            },
            difficulty: "easy",
            category: "behavioral"
        },
        {
            q: "Describe a time you had to learn a new skill or technology quickly. How did you approach it?",
            star: {
                S: "What was the new skill and why was it urgent?",
                T: "What was at stake if you failed to learn it quickly?",
                A: "How did you structure your learning? Resources, mentors, practice?",
                R: "How quickly did you become productive and what did you ship?"
            },
            difficulty: "easy",
            category: "behavioral"
        }
    ],
    technical: [
        {
            q: "Walk me through how you would design a scalable backend API for 1 million concurrent users.",
            answerText: "Discuss horizontal scaling strategies (load balancing, stateless services), database sharding vs replication, caching layers (Redis/CDN), async queues (Kafka/SQS), and monitoring with distributed tracing. Mention rate limiting and circuit breakers for resilience.",
            difficulty: "hard",
            category: "technical"
        },
        {
            q: "Explain how you optimise a slow database query in production without downtime.",
            answerText: "Start with EXPLAIN ANALYZE to diagnose. Add composite indexes on high-cardinality columns used in WHERE/JOIN. Explore query rewrites, denormalisation for read-heavy paths, and partial indexes. Use read replicas to offload analytics queries. Deploy migration with zero-downtime index creation.",
            difficulty: "hard",
            category: "technical"
        },
        {
            q: "What is your approach to CI/CD pipeline design for a microservices architecture?",
            answerText: "Define per-service pipelines with isolated build, test, and deploy stages. Use artifact registries (ECR/GCR), feature flags for safe rollouts, and canary/blue-green deployments. Automated integration + smoke tests gate promotions to production. Include rollback triggers on error-rate spikes.",
            difficulty: "medium",
            category: "technical"
        },
        {
            q: "How would you implement authentication and authorisation in a modern web app?",
            answerText: "Use OAuth 2.0 / OpenID Connect for federated identity. Issue short-lived JWTs with refresh token rotation. Store tokens in httpOnly cookies (not localStorage). Implement RBAC at the API gateway and row-level security in the database. Add MFA and anomaly detection for sensitive ops.",
            difficulty: "medium",
            category: "technical"
        },
        {
            q: "Describe your testing strategy for a critical feature before shipping to production.",
            answerText: "Layer tests: unit (fast, isolated, 80% coverage target), integration (service boundaries), contract (Pact for microservices), E2E (Playwright/Cypress for critical flows). Add property-based and load tests. Use feature flags to progressively roll out and monitor error rates in real traffic.",
            difficulty: "easy",
            category: "technical"
        }
    ],
    leadership: [
        {
            q: "How do you prioritise competing features and stakeholder requests when resources are limited?",
            star: {
                S: "Describe the competing demands and stakeholder landscape.",
                T: "Your role: tech lead, PM, or principal engineer making the call?",
                A: "Framework: RICE, MoSCoW, or impact vs. effort matrix. How you communicated trade-offs.",
                R: "What shipped, what was deferred, and what was the business impact?"
            },
            difficulty: "hard",
            category: "leadership"
        },
        {
            q: "Tell me about a time you mentored a junior colleague or grew a team member significantly.",
            star: {
                S: "Who was this person and what were their gaps?",
                T: "What was your responsibility in their growth?",
                A: "How did you structure feedback, pair programming, or stretch assignments?",
                R: "What did they go on to accomplish? How did it change team capacity?"
            },
            difficulty: "medium",
            category: "leadership"
        },
        {
            q: "Describe how you've handled a high-severity production incident as the on-call lead.",
            star: {
                S: "What was the incident — severity, user impact, time of day?",
                T: "Were you the primary responder, incident commander, or communicator?",
                A: "Diagnosis, mitigation, communication cadence to stakeholders.",
                R: "Time to resolution, user impact minimised, postmortem improvements."
            },
            difficulty: "hard",
            category: "leadership"
        },
        {
            q: "How do you drive adoption of a new engineering process or standard across a team that's resistant to change?",
            star: {
                S: "What was the new process and why was the team resistant?",
                T: "Were you the one proposing the change or enforcing it?",
                A: "How you built buy-in: demos, pilot teams, data-driven arguments, champions?",
                R: "Adoption rate achieved and measurable improvement in quality or velocity?"
            },
            difficulty: "medium",
            category: "leadership"
        }
    ],
    situational: [
        {
            q: "You've just joined a new team and discovered the codebase has significant technical debt. What do you do in your first 90 days?",
            answerText: "Month 1: Listen and learn — understand current pain points, talk to engineers, PMs, and support. Document the debt in a shared backlog. Month 2: Ship a quick win to build credibility. Propose a debt-reduction roadmap with business-value framing. Month 3: Negotiate 20% capacity for debt work within sprint cycles. Measure and report velocity improvement.",
            difficulty: "medium",
            category: "situational"
        },
        {
            q: "A key stakeholder asks you to skip testing to hit a launch deadline. How do you respond?",
            answerText: "Acknowledge the deadline pressure and business importance. Quantify the risk: 'If we skip smoke tests, we have a 30% chance of a P0 incident that costs 4× the time to fix.' Offer alternatives: reduce scope, defer non-critical features, or deploy behind a feature flag to 5% of users first. Frame it as protecting the launch, not blocking it.",
            difficulty: "hard",
            category: "situational"
        },
        {
            q: "Your team's velocity has dropped 30% over the last two sprints. How do you diagnose and address it?",
            answerText: "Run a root cause analysis: check for scope creep, unplanned interruptions, unresolved blockers, team morale, or unclear requirements. Use a retrospective to surface hidden issues. Audit sprint ceremonies for inefficiency. Look at external dependencies and reduce WIP. Implement 'focus Fridays' or designated deep-work blocks.",
            difficulty: "medium",
            category: "situational"
        },
        {
            q: "You're asked to build a feature that you believe is technically wrong or won't solve the user problem. What do you do?",
            answerText: "Clarify the underlying user problem first — the feature may be a proxy solution. Present your concerns with data or prototypes. Propose an A/B test or spike to validate assumptions cheaply. If overruled, document your concerns clearly, commit to the decision as a team, and instrument the feature to measure outcomes. Use results to inform future decisions.",
            difficulty: "hard",
            category: "situational"
        }
    ]
};

class InterviewPrepEngine {
    /**
     * Generate heuristic-based questions personalised to resume data.
     * Selects questions, injects resume context into STAR answers.
     */
    static generate(resumeData, targetRole, difficulty) {
        const name = resumeData.personal?.fullName?.split(" ")[0] || "you";
        const jobTitle = resumeData.personal?.jobTitle || "professional";
        const topSkills = (resumeData.skills?.tech || "").split(",").slice(0, 4).map(s => s.trim()).filter(Boolean);
        const topExp = resumeData.experience?.[0];
        const topBullet = topExp?.bullets?.[0] || "led cross-functional engineering initiatives";
        const company = topExp?.company || "your previous employer";
        const role = targetRole || jobTitle;

        const questions = [];

        // --- BEHAVIORAL (2 questions) ---
        const bqs = this._shuffle(INTERVIEW_BANK.behavioral).slice(0, 2);
        bqs.forEach(q => {
            const answer = this._buildStarAnswer(q.star, { name, jobTitle, company, topBullet, topSkills, role });
            questions.push({ ...q, builtAnswer: answer, difficulty: this._scaleDifficulty(q.difficulty, difficulty) });
        });

        // --- TECHNICAL (2 questions) ---
        const tqs = this._shuffle(INTERVIEW_BANK.technical).slice(0, 2);
        tqs.forEach(q => {
            const contextNote = topSkills.length > 0
                ? ` Given your experience with ${topSkills.slice(0, 2).join(" and ")}, be prepared to go deep on implementation trade-offs.`
                : "";
            questions.push({ ...q, builtAnswer: (q.answerText || "") + contextNote, difficulty: this._scaleDifficulty(q.difficulty, difficulty) });
        });

        // --- LEADERSHIP (1 question) ---
        const lq = this._shuffle(INTERVIEW_BANK.leadership)[0];
        const lAnswer = this._buildStarAnswer(lq.star, { name, jobTitle, company, topBullet, topSkills, role });
        questions.push({ ...lq, builtAnswer: lAnswer, difficulty: this._scaleDifficulty(lq.difficulty, difficulty) });

        // --- SITUATIONAL (2 questions) ---
        const sqs = this._shuffle(INTERVIEW_BANK.situational).slice(0, 2);
        sqs.forEach(q => {
            questions.push({ ...q, builtAnswer: q.answerText || "", difficulty: this._scaleDifficulty(q.difficulty, difficulty) });
        });

        // --- RESUME-SPECIFIC DEEP DIVE ---
        if (topExp) {
            questions.push({
                q: `In your role as ${topExp.role || jobTitle} at ${topExp.company || company}, you mention "${(topBullet || "").substring(0, 60)}…". Can you walk us through the technical decisions and trade-offs you made?`,
                builtAnswer: `Use this as an opportunity to walk the interviewer through your thought process: the problem context, the options considered, why you chose this approach, and what you'd do differently. Draw from: ${topBullet}`,
                difficulty: "hard",
                category: "technical"
            });
        }

        return questions;
    }

    static _buildStarAnswer(star, ctx) {
        if (!star) return "";
        const { jobTitle, company, topBullet, topSkills } = ctx;
        const skillList = topSkills.length > 0 ? topSkills.join(", ") : "your core technical stack";
        return [
            `<span class="star-label star-s">S</span> ${star.S} (e.g. in your ${jobTitle} role at ${company})`,
            `<span class="star-label star-t">T</span> ${star.T}`,
            `<span class="star-label star-a">A</span> ${star.A} Your skills in ${skillList} may be relevant here.`,
            `<span class="star-label star-r">R</span> ${star.R} Reference: "${(topBullet || "").substring(0, 80)}…"`
        ].join("<br><br>");
    }

    static _scaleDifficulty(base, level) {
        const map = {
            entry:  { easy: "easy", medium: "easy",   hard: "medium" },
            mid:    { easy: "easy", medium: "medium",  hard: "hard"   },
            lead:   { easy: "medium", medium: "hard",  hard: "hard"   },
            exec:   { easy: "hard",   medium: "hard",  hard: "hard"   }
        };
        return map[level]?.[base] ?? base;
    }

    static _shuffle(arr) {
        return [...arr].sort(() => Math.random() - 0.5);
    }

    /**
     * Build LLM prompt for generating custom interview questions.
     */
    static buildLLMPrompt(resumeData, targetRole, difficulty) {
        const expBlock = (resumeData.experience || []).slice(0, 2).map(e =>
            `${e.role} at ${e.company}: ${(e.bullets || []).join(" | ")}`
        ).join("\n");
        const skills = [resumeData.skills?.tech, resumeData.skills?.tools].filter(Boolean).join(", ");

        return `You are an expert technical interviewer at a top technology company.

CANDIDATE PROFILE:
Name: ${resumeData.personal?.fullName || "Candidate"}
Title: ${resumeData.personal?.jobTitle || "Professional"}
Target Role: ${targetRole || resumeData.personal?.jobTitle || "Senior Engineer"}
Interview Level: ${difficulty}
Experience: ${expBlock || "Not provided"}
Skills: ${skills || "Not provided"}
Summary: ${resumeData.summary || "Not provided"}

Generate 7 personalized interview questions for this candidate. Mix categories: 2 Behavioral, 2 Technical, 1 Leadership, 2 Situational.

Return ONLY a valid JSON array with no markdown fences:
[
  {
    "q": "<the interview question>",
    "category": "<behavioral|technical|leadership|situational>",
    "difficulty": "<easy|medium|hard>",
    "builtAnswer": "<a detailed model answer or STAR-format guidance using HTML: use <span class='star-label star-s'>S</span> etc for STAR format>"
  }
]

Make the questions SPECIFIC to this candidate's experience and skills. Reference their actual background.`;
    }
}
