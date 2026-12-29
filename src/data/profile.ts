export interface ExperienceItem {
  id: string;
  period: string;
  company: string;
  role: string;
  location: string;
  bullets: { label: string; detail: string }[];
  stack: string[];
}

export interface SkillDomain {
  id: string;
  code: string;
  title: string;
  icon: 'cloud' | 'server' | 'frontend' | 'database' | 'radar';
  description: string;
  items: string[];
}

export const profile = {
  fullName: 'Wong Hoi Him, Kelvin',
  shortName: 'Kelvin Wong',
  handle: 'gura0504',
  role: 'Software Engineer | Full Stack Developer',
  location: 'Hong Kong',
  timezone: 'Asia/Hong_Kong',
  email: 'emofz0504@gmail.com',
  githubUrl: 'https://github.com/gura0504',
  siteUrl: 'https://gura0504.github.io',
  languages: ['English (Professional)', 'Cantonese (Native)', 'Putonghua (Fluent)'],
  typewriterPhrases: [
    'Full Stack Software Engineer',
    'Cloud & Production Systems Builder',
    'Retro-Web & Physics Tinkerer',
    'Midnight Desk Cat Lover',
  ],
  heroSummary:
    'Software engineer in Hong Kong with 4+ years delivering secure government and enterprise web platforms—and building playful interactive simulations, AI automations, and pixel-flavored web tools after midnight.',
  professionalSummary:
    'Full Stack Software Engineer with over 4 years of experience delivering secure, high-availability web applications for government and enterprise sectors. Hands-on experience in Government Cloud Infrastructure Services (GCIS) production setup, RHEL server administration, security compliance, and full-SDLC delivery from UAT, drill test, stress test, and penetration test to production launch. Skilled in modern web frameworks (React.js, Next.js, Node.js), legacy Java/J2EE modernization, high-volume MySQL database support, centralized observability (Grafana, Prometheus, Loki), and AI-assisted development workflows.',
  aboutParagraphs: [
    'By day, I architect and ship mission-critical web platforms in Hong Kong—spanning Government Cloud Infrastructure Services (GCIS) production setups, RHEL hardening, WCAG 2.1 Level AA e-services, high-volume MySQL search pipelines, and legacy Java/J2EE containerization.',
    'After midnight, this site is my launchpad for side quests: browser-native 3D physics trainers, zero-cost AI briefing pipelines, and tactile pixel-art interfaces inspired by late-night Japanese indie web culture and retro desktop operating systems.',
    'I care equally about production resilience and craft—whether diagnosing a peak-traffic SQL bottleneck, containerizing an RS232 legacy service, or tuning the physics of a two-prong Japanese claw machine.',
  ],
  quickFacts: [
    { value: '4+ YRS', label: 'PRODUCTION ENGINEERING' },
    { value: '900K+', label: 'RECORDS REAL-TIME SEARCH' },
    { value: 'WCAG AA', label: 'PUBLIC E-SERVICE DELIVERY' },
  ],
  education: {
    degree: 'Bachelor of Engineering — Major in Information Engineering, Minor in Computer Science',
    institution: 'The Chinese University of Hong Kong (CUHK)',
    period: '2017.09 – 2021.08',
  },
} as const;

export const experiences: ExperienceItem[] = [
  {
    id: 'cr-wise-ai',
    period: '2024.11 – 2026.06',
    company: 'C&R Wise AI Limited',
    role: 'Software Developer',
    location: 'Hong Kong',
    bullets: [
      {
        label: 'GCIS Production Setup & Full SDLC Delivery',
        detail:
          'Supported end-to-end delivery of a greenfield government web platform hosted on GCIS, covering RHEL server configuration, WAF networking, daily server/database backups, and routine security patching.',
      },
      {
        label: 'Testing, Accessibility & Launch',
        detail:
          'Coordinated UAT, drill tests, stress/load tests, penetration tests, and production rollout for public-facing government e-services achieving WCAG 2.1 Level AA compliance.',
      },
      {
        label: 'Java / J2EE Legacy Modernization',
        detail:
          'Maintained and modernized a legacy Java/J2EE RS232-to-XML data transformation workload, containerizing it in Dockerized Windows environments and migrating legacy IPC systems with hardened patching.',
      },
      {
        label: 'High-Volume Database & AI Workflows',
        detail:
          'Engineered MySQL production databases powering 900,000+ trademark record imports and real-time search queries alongside an AI-powered image comparison engine and document workflows.',
      },
      {
        label: 'Observability, Cloud & Stakeholder Delivery',
        detail:
          'Built centralized monitoring with Grafana, Prometheus, and Loki; revamped internal CMS infrastructure on Azure Web Services with ADFS authentication; authored technical specifications and led technical discussions with government stakeholders.',
      },
    ],
    stack: [
      'GCIS',
      'RHEL',
      'WAF',
      'Java/J2EE',
      'React.js',
      'Next.js',
      'Node.js',
      'Fastify',
      'MySQL',
      'Docker',
      'Nginx',
      'Grafana',
      'Prometheus',
      'Loki',
      'Azure',
      'ADFS',
      'n8n',
    ],
  },
  {
    id: 'accenture',
    period: '2022.04 – 2024.03',
    company: 'Accenture',
    role: 'Application Development Analyst',
    location: 'Hong Kong',
    bullets: [
      {
        label: 'Scalable E-Commerce Engineering',
        detail:
          'Engineered and maintained high-volume Magento, PHP, and JavaScript e-commerce web applications, optimizing server-side logic and SQL queries for peak transactional loads.',
      },
      {
        label: 'Production Performance Diagnostics',
        detail:
          'Diagnosed and resolved complex production bottlenecks using NewRelic telemetry and SQL execution analysis to sustain stability and responsiveness during traffic spikes.',
      },
      {
        label: 'Cross-Team Delivery',
        detail:
          'Coordinated across offshore engineering teams to ship critical features, shortening deployment lead times and lifting overall usability.',
      },
    ],
    stack: ['PHP', 'Magento', 'JavaScript', 'SQL', 'NewRelic', 'Apache', 'Nginx', 'Composer', 'Tableau'],
  },
  {
    id: 'acs',
    period: '2021.08 – 2022.03',
    company: 'Advanced Card Systems Ltd.',
    role: 'Software Developer',
    location: 'Hong Kong',
    bullets: [
      {
        label: 'AFC System UI & Hardware Validation',
        detail:
          'Designed and built responsive UI/UX components for Automatic Fare Collection (AFC) systems using C++ and Qt Creator on Linux, executing end-to-end hardware-software validation.',
      },
    ],
    stack: ['C++', 'Qt Creator', 'Linux'],
  },
];

export const skillDomains: SkillDomain[] = [
  {
    id: 'cloud-infra',
    code: 'SYS.01',
    title: 'Cloud & GCIS Infra',
    icon: 'cloud',
    description: 'Production government cloud architecture, Linux server hardening, and containerized deployments.',
    items: [
      'GCIS Production Setup',
      'RHEL Admin & Patching',
      'WAF Networking',
      'Daily Server/DB Backup',
      'Azure Web Services',
      'Azure DevOps',
      'Docker',
      'Nginx',
      'Apache',
    ],
  },
  {
    id: 'backend',
    code: 'SYS.02',
    title: 'Backend & Enterprise Java',
    icon: 'server',
    description: 'APIs, legacy system containerization, and high-throughput web application backends.',
    items: [
      'Java / J2EE',
      'RS232-to-XML Pipelines',
      'Node.js',
      'Fastify',
      'Express',
      'PHP',
      'Laravel',
      'C#',
      'C++',
    ],
  },
  {
    id: 'frontend',
    code: 'SYS.03',
    title: 'Frontend & Web Craft',
    icon: 'frontend',
    description: 'Accessible public e-services, modern reactive frameworks, and tactile interactive UIs.',
    items: [
      'React.js',
      'Next.js',
      'Astro',
      'TypeScript / JS',
      'HTML5 / CSS3',
      'Tailwind CSS',
      'shadcn/ui',
      'Zustand',
      'WCAG 2.1 AA',
    ],
  },
  {
    id: 'database',
    code: 'SYS.04',
    title: 'Database & Data Processing',
    icon: 'database',
    description: 'High-volume ingestion, query tuning, full-text indexing, and async messaging.',
    items: [
      'MySQL (900K+ Records)',
      'SQL Optimization',
      'MongoDB',
      'Firebase',
      'Elasticsearch',
      'RabbitMQ',
    ],
  },
  {
    id: 'observability-ai',
    code: 'SYS.05',
    title: 'Observability, AI & Delivery',
    icon: 'radar',
    description: 'Centralized log/metric telemetry, AI-assisted engineering workflows, and security-tested launches.',
    items: [
      'Grafana',
      'Prometheus',
      'Loki',
      'NewRelic',
      'AI Coding Agents',
      'AI Image Comparison',
      'UAT / Drill / Stress / Pentest',
      'Technical Specs',
    ],
  },
];
