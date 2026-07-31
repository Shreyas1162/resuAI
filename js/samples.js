/* ==========================================
   ResuAI Sample Resume Data & Job Descriptions
   ========================================== */

const SAMPLE_PROFILES = {
    swe: {
        id: "swe",
        title: "Senior Full-Stack & Cloud Engineer",
        category: "Software Engineering",
        badgeColor: "primary",
        estimatedScore: 88,
        personal: {
            fullName: "Alex Morgan",
            jobTitle: "Senior Full-Stack & Cloud Engineer",
            email: "alex.morgan@techmail.io",
            phone: "+1 (415) 890-2134",
            location: "San Francisco, CA",
            linkedin: "linkedin.com/in/alexmorgan-dev",
            website: "github.com/alexmorgan-dev"
        },
        summary: "High-impact Senior Software Engineer with 7+ years of experience designing microservices architectures and high-concurrency web applications. Proven track record of architecting cloud systems that scaled platform throughput by 150% while slashing cloud latency by 35%. Expert in TypeScript, React, Node.js, AWS, and Distributed Systems.",
        experience: [
            {
                id: "exp_1",
                role: "Senior Full-Stack Engineer",
                company: "CloudScale Systems Inc.",
                location: "San Francisco, CA",
                startDate: "2021-03",
                endDate: "Present",
                isCurrent: true,
                bullets: [
                    "Architected and deployed a multi-tenant microservices backend handling 4.5M+ daily requests using Node.js, TypeScript, and AWS Lambda.",
                    "Spearheaded database query optimization across PostgreSQL cluster, reducing average response latency by 42% for 120,000 active users.",
                    "Led a cross-functional team of 6 engineers to build real-time collaborative dashboard using WebSocket and React, boosting user retention by 28%.",
                    "Automated CI/CD pipelines with GitHub Actions and Docker, accelerating weekly release cycles from 3 days down to 15 minutes."
                ]
            },
            {
                id: "exp_2",
                role: "Software Engineer",
                company: "Apex Digital Solutions",
                location: "San Jose, CA",
                startDate: "2018-06",
                endDate: "2021-02",
                isCurrent: false,
                bullets: [
                    "Developed payment gateway integrations processing over $12M in annual transactional volume with 99.99% uptime compliance.",
                    "Refactored legacy monolithic codebase into modular GraphQL APIs, decreasing frontend bundle sizes by 30% and page load times by 1.2s.",
                    "Mentored 4 junior developers and initiated unit testing standards that increased code coverage from 45% to 88%."
                ]
            }
        ],
        education: [
            {
                id: "edu_1",
                degree: "Bachelor of Science in Computer Science",
                institution: "University of California, Berkeley",
                location: "Berkeley, CA",
                startDate: "2014-08",
                endDate: "2018-05",
                details: "Graduated Magna Cum Laude (GPA 3.85/4.0). Specialization in Distributed Computing and Machine Learning."
            }
        ],
        skills: {
            tech: "JavaScript, TypeScript, React, Node.js, Python, PostgreSQL, Redis, AWS (S3, Lambda, EC2), Docker, Kubernetes, GraphQL",
            tools: "Git, CI/CD, Jest, Webpack, Vite, Terraform, Prometheus, Datadog",
            soft: "Agile / Scrum, System Architecture Design, Technical Leadership, Code Reviews"
        },
        certifications: "AWS Certified Solutions Architect, Certified Scrum Developer",
        projects: [
            {
                id: "proj_1",
                name: "Real-Time Telemetry Dashboard",
                tech: "React, Node.js, WebSockets, TimescaleDB",
                link: "github.com/alexmorgan-dev/telemetry-view",
                description: "Built open-source telemetry dashboard for IoT devices monitoring 10,000+ metrics per second."
            }
        ],
        sampleJobDesc: `Senior Full Stack Engineer Job Description:
We are looking for a Senior Full Stack Engineer with strong experience in React, Node.js, TypeScript, and AWS cloud infrastructure. 

Responsibilities:
- Design and scale distributed microservices handling high concurrency traffic.
- Optimize database queries (PostgreSQL / Redis) and improve API response latency.
- Lead CI/CD automation, unit testing, and Docker container orchestration.`
    },

    pm: {
        id: "pm",
        title: "Lead Technical Product Manager",
        category: "Product & Strategy",
        badgeColor: "accent",
        estimatedScore: 85,
        personal: {
            fullName: "Samantha Reed",
            jobTitle: "Lead Technical Product Manager",
            email: "samantha.reed@pmgrowth.com",
            phone: "+1 (212) 555-9831",
            location: "New York, NY",
            linkedin: "linkedin.com/in/samanthareed-pm",
            website: "samanthareed.io"
        },
        summary: "Data-driven Lead Product Manager with 6+ years delivering high-growth SaaS products from 0-to-1. Championed product strategy for fintech platform that scaled ARR from $2.5M to $11M in 24 months. Passionate about AI-driven workflows, user funnel optimization, and cross-functional team empowerment.",
        experience: [
            {
                id: "exp_1",
                role: "Lead Product Manager",
                company: "FinFlow Technologies",
                location: "New York, NY",
                startDate: "2021-09",
                endDate: "Present",
                isCurrent: true,
                bullets: [
                    "Spearheaded product strategy for B2B payment automation suite, growing monthly active users by 210% and ARR by $8.5M.",
                    "Defined product roadmap and led 2 engineering pods (14 engineers/designers) across 2-week Agile sprint cycles.",
                    "Engineered AI onboarding flow that reduced customer time-to-value from 14 days to 4 hours and lowered churn by 18%.",
                    "Conducted 50+ customer interviews and quantitative funnel analyses to prioritize feature backlog."
                ]
            },
            {
                id: "exp_2",
                role: "Senior Product Manager",
                company: "VenturePulse Inc.",
                location: "New York, NY",
                startDate: "2018-11",
                endDate: "2021-08",
                isCurrent: false,
                bullets: [
                    "Launched mobile analytics feature adopted by 75,000+ enterprise users within 60 days of release.",
                    "Optimized subscription conversion funnel through A/B testing, increasing trial-to-paid conversion rate by 34%."
                ]
            }
        ],
        education: [
            {
                id: "edu_1",
                degree: "Master of Business Administration (MBA)",
                institution: "Columbia Business School",
                location: "New York, NY",
                startDate: "2016-09",
                endDate: "2018-05",
                details: "Concentration in Tech & Product Innovation."
            }
        ],
        skills: {
            tech: "Product Strategy, Roadmap Planning, A/B Testing, User Research, Funnel Optimization, SQL, Mixpanel, Amplitude, Figma",
            tools: "Jira, Confluence, Linear, Notion, Tableau",
            soft: "Executive Stakeholder Management, Agile Scrum, Go-to-Market (GTM) Execution"
        },
        certifications: "Certified Professional Product Manager (CPPM)",
        projects: [
            {
                id: "proj_1",
                name: "AI Payment Assistant Launch",
                tech: "Product Discovery, LLM Integration, Mixpanel",
                link: "finflow.com/ai-assistant",
                description: "Managed end-to-end launch of automated invoice assistant driving $1.2M in net new expansion ARR."
            }
        ],
        sampleJobDesc: `Lead Product Manager Job Description:
Seeking a Lead Product Manager to drive product strategy, user growth, and roadmap execution for our fast-growing SaaS platform.`
    },

    data: {
        id: "data",
        title: "Senior AI & Data Scientist",
        category: "Artificial Intelligence",
        badgeColor: "success",
        estimatedScore: 92,
        personal: {
            fullName: "Dr. Marcus Vance",
            jobTitle: "Senior AI & Data Scientist",
            email: "marcus.vance@ai-labs.org",
            phone: "+1 (650) 412-9901",
            location: "Palo Alto, CA",
            linkedin: "linkedin.com/in/marcusvance-ai",
            website: "marcusvance-ai.github.io"
        },
        summary: "AI Researcher and Data Scientist with 6+ years building state-of-the-art NLP, LLM fine-tuning, and computer vision models. Deployed predictive infrastructure driving $5M+ operational cost savings for Fortune 500 enterprise clients.",
        experience: [
            {
                id: "exp_1",
                role: "Senior AI Research Scientist",
                company: "NeuralPulse AI",
                location: "Palo Alto, CA",
                startDate: "2021-01",
                endDate: "Present",
                isCurrent: true,
                bullets: [
                    "Fine-tuned Llama-3 and BERT models for specialized domain retrieval, improving precision by 24% over baseline GPT-4.",
                    "Architected RAG (Retrieval-Augmented Generation) pipeline using VectorDB (Pinecone) handling 1.8M daily document queries.",
                    "Published 3 peer-reviewed research papers on transformer model compression and quantization techniques."
                ]
            }
        ],
        education: [
            {
                id: "edu_1",
                degree: "Ph.D. in Computer Science & Machine Learning",
                institution: "Stanford University",
                location: "Stanford, CA",
                startDate: "2015-09",
                endDate: "2020-12",
                details: "Thesis on Efficient Transformer Architectures and Vector Embeddings."
            }
        ],
        skills: {
            tech: "Python, PyTorch, TensorFlow, Hugging Face, LLMs, RAG, LangChain, Vector Databases (Pinecone, Chroma), SQL, Spark, CUDA",
            tools: "MLflow, Docker, Kubernetes, AWS SageMaker, Weights & Biases",
            soft: "Research Leadership, Technical Publications, Problem Solving"
        },
        certifications: "TensorFlow Certified Developer, NVIDIA Deep Learning Specialist",
        projects: [
            {
                id: "proj_1",
                name: "Open-Source Quantization Library",
                tech: "Python, PyTorch, CUDA",
                link: "github.com/marcusvance-ai/fast-quant",
                description: "Developed open-source PyTorch compression tool with 3,000+ GitHub stars."
            }
        ],
        sampleJobDesc: `Senior AI Data Scientist Job Description:
Looking for an experienced Data Scientist / AI Engineer to build scalable machine learning models, fine-tune LLMs, and implement RAG systems.`
    },

    marketing: {
        id: "marketing",
        title: "Growth Marketing Director",
        category: "Marketing & Growth",
        badgeColor: "warning",
        estimatedScore: 84,
        personal: {
            fullName: "Elena Rostova",
            jobTitle: "Growth Marketing Director",
            email: "elena.r@growthlabs.co",
            phone: "+1 (312) 884-3029",
            location: "Chicago, IL",
            linkedin: "linkedin.com/in/elenarostova-marketing",
            website: "elenarostova.co"
        },
        summary: "Strategic Growth Marketing Director with 8+ years experience scaling annual marketing pipeline from $3M to $25M. Proven expertise in multi-channel paid acquisition, SEO strategy, content marketing, and lifecycle email automation.",
        experience: [
            {
                id: "exp_1",
                role: "Director of Growth Marketing",
                company: "Scaleup SaaS Corp",
                location: "Chicago, IL",
                startDate: "2020-04",
                endDate: "Present",
                isCurrent: true,
                bullets: [
                    "Managed $2.4M annual digital advertising budget across Google Ads, LinkedIn, and Paid Social, achieving 3.8x ROAS.",
                    "Scaled organic search traffic by 340% in 12 months through technical SEO audits and high-converting content hubs.",
                    "Built customer lifecycle email nurture series generating $1.8M in net new pipeline annually."
                ]
            }
        ],
        education: [
            {
                id: "edu_1",
                degree: "Bachelor of Science in Marketing",
                institution: "Northwestern University",
                location: "Evanston, IL",
                startDate: "2012-09",
                endDate: "2016-06",
                details: "Graduated with Honors."
            }
        ],
        skills: {
            tech: "Growth Marketing, SEO, SEM, Paid Social, Google Ads, LinkedIn Ads, Conversion Rate Optimization (CRO), HubSpot, Marketo",
            tools: "Google Analytics 4, Ahrefs, SEMrush, Optimizely, Salesforce",
            soft: "Campaign Strategy, Team Leadership, Budget Management"
        },
        certifications: "Google Ads Search Certified, HubSpot Inbound Marketing",
        projects: [
            {
                id: "proj_1",
                name: "SaaS Organic Traffic Scaling Engine",
                tech: "SEO, Content Hubs, Google Analytics",
                link: "scaleupsaas.co/blog",
                description: "Built SEO hub driving 450,000+ organic monthly sessions."
            }
        ],
        sampleJobDesc: `Growth Marketing Director Job Description:
Seeking a Growth Marketing Director to own multi-channel paid acquisition, SEO performance, and pipeline growth.`
    },

    finance: {
        id: "finance",
        title: "Senior Financial Analyst & Modeler",
        category: "Finance & Banking",
        badgeColor: "info",
        estimatedScore: 78,
        personal: {
            fullName: "David Chen",
            jobTitle: "Senior Financial Analyst",
            email: "david.chen@finadvisors.com",
            phone: "+1 (212) 309-8812",
            location: "New York, NY",
            linkedin: "linkedin.com/in/davidchen-cfa",
            website: ""
        },
        summary: "Analytical Financial Analyst with 5+ years of experience in corporate FP&A, valuation modeling, and M&A due diligence. Built financial models evaluating $250M+ in acquisition targets.",
        experience: [
            {
                id: "exp_1",
                role: "Senior Financial Analyst",
                company: "Apex Capital Partners",
                location: "New York, NY",
                startDate: "2021-06",
                endDate: "Present",
                isCurrent: true,
                bullets: [
                    "Constructed DCF and LBO financial models for 8 acquisition targets valued between $15M and $80M.",
                    "Automated quarterly FP&A reporting in Excel and Power BI, reducing report preparation time by 18 hours per cycle.",
                    "Collaborated with C-suite executives to optimize annual operating budget across 4 business divisions."
                ]
            }
        ],
        education: [
            {
                id: "edu_1",
                degree: "Bachelor of Science in Finance & Economics",
                institution: "NYU Stern School of Business",
                location: "New York, NY",
                startDate: "2015-09",
                endDate: "2019-05",
                details: "GPA 3.8/4.0."
            }
        ],
        skills: {
            tech: "Financial Modeling, Valuation (DCF/LBO), FP&A, Forecasting, Corporate Accounting, SQL, Python for Finance",
            tools: "Excel (VBA/Macros), Power BI, Bloomberg Terminal, Tableau",
            soft: "Stakeholder Presentation, Analytical Thinking, Risk Assessment"
        },
        certifications: "Chartered Financial Analyst (CFA Level II Candidate)",
        projects: [],
        sampleJobDesc: `Senior Financial Analyst Job Description:
Looking for a Senior Financial Analyst to build DCF valuation models, manage quarterly FP&A forecasting, and assist in corporate M&A evaluation.`
    },

    devops: {
        id: "devops",
        title: "DevOps & Cloud Systems Architect",
        category: "Cloud Infrastructure",
        badgeColor: "primary",
        estimatedScore: 90,
        personal: {
            fullName: "Vikram Sharma",
            jobTitle: "Principal DevOps & Cloud Architect",
            email: "vikram.s@cloudnative.dev",
            phone: "+1 (408) 771-0029",
            location: "Austin, TX",
            linkedin: "linkedin.com/in/vikramsharma-devops",
            website: "vikramsharma.dev"
        },
        summary: "Principal DevOps Architect with 8+ years experience designing Kubernetes clusters, Infrastructure-as-Code (Terraform), and zero-trust cloud security protocols for multi-cloud environments (AWS & GCP).",
        experience: [
            {
                id: "exp_1",
                role: "Principal Cloud Architect",
                company: "Kubernetes Platform Labs",
                location: "Austin, TX",
                startDate: "2020-08",
                endDate: "Present",
                isCurrent: true,
                bullets: [
                    "Architected auto-scaling EKS Kubernetes infrastructure supporting 10M+ daily active sessions with 99.99% service availability.",
                    "Reduced monthly AWS infrastructure expenditure by $42,000 (32% cost savings) using spot instances and Terraform optimization.",
                    "Implemented DevSecOps security scanning in CI/CD pipeline, catching 100% of critical vulnerabilities before production releases."
                ]
            }
        ],
        education: [
            {
                id: "edu_1",
                degree: "Bachelor of Science in Information Technology",
                institution: "University of Texas at Austin",
                location: "Austin, TX",
                startDate: "2012-09",
                endDate: "2016-05"
            }
        ],
        skills: {
            tech: "AWS, GCP, Kubernetes (EKS/GKE), Terraform, Docker, CI/CD (GitHub Actions, ArgoCD), Python, Bash, Prometheus, Grafana",
            tools: "Ansible, Helm, Datadog, CloudWatch, Vault",
            soft: "Site Reliability Engineering (SRE), Security Governance, Multi-Cloud Strategy"
        },
        certifications: "AWS Certified DevOps Engineer Professional, Certified Kubernetes Administrator (CKA)",
        projects: [],
        sampleJobDesc: `DevOps & Cloud Architect Job Description:
Seeking a Principal Cloud Architect with expertise in AWS, Kubernetes (EKS), Terraform, CI/CD, and infrastructure cost optimization.`
    }
};
