export interface NavItem {
  id: string;
  label: string;
  href: string;
}

export interface ProjectItem {
  slug: string;
  index: string;
  hudCode: string;
  title: string;
  description: string;
  contribution: string;
  tech: string[];
  year: string;
  status: string;
  link: string;
  screenshots: string[];
}

export interface SkillGroup {
  category: string;
  items: string[];
}

export interface SocialLinkItem {
  id: "github" | "linkedin" | "email";
  label: string;
  value: string;
  external: boolean;
}

export interface PortfolioContent {
  person: {
    name: string;
    wordmark: string;
    monogram: string;
    copyrightLine: string;
    introBlurb: string;
    headlineLines: [string, string];
    heroSub: string;
    heroCta: string;
    photo: string;
  };
  nav: NavItem[];
  links: {
    linkedin: string;
    github: string;
    email: string;
  };
  socialsCarousel: SocialLinkItem[];
  about: {
    heading: string;
    paragraph: string;
    currentlyLearning: string;
  };
  projects: ProjectItem[];
  educationSkills: {
    heading: string;
    education: {
      subheading: string;
      degree: string;
      institution: string;
      year: string;
    };
    internship: {
      subheading: string;
      role: string;
      dates: string;
    };
    certifications: {
      subheading: string;
      items: string[];
    };
    skills: {
      subheading: string;
      groups: SkillGroup[];
    };
  };
  contact: {
    headingLines: [string, string];
    ctaLabel: string;
  };
  footer: {
    copyrightName: string;
    year: string;
  };
}

export const portfolioContent: PortfolioContent = {
  person: {
    name: "Ritheesh",
    wordmark: "RITHEESH",
    monogram: "R",
    copyrightLine: "// © 2026 Ritheesh",
    introBlurb:
      "B.E. Computer Science student at Dr. NGP Institute of Technology. Developer, technology enthusiast. I enjoy building IoT projects and web apps.",
    headlineLines: ["IDEAS INTO", "DIGITAL REALITY."],
    heroSub: "Computer Science Student. Developer. Technology Enthusiast.",
    heroCta: "View Projects",
    photo: "[ADD PHOTO]",
  },
  nav: [
    { id: "home", label: "HOME", href: "#home" },
    { id: "work", label: "WORK", href: "#work" },
    { id: "about", label: "ABOUT", href: "#about" },
    { id: "skills", label: "EDUCATION & SKILLS", href: "#skills" },
    { id: "contact", label: "CONTACT", href: "#contact" },
  ],
  links: {
    linkedin: "https://www.linkedin.com/in/ritheesh-selvakumar-d",
    github: "https://github.com/critheesh-cmyk",
    email: "[critheesh@gmail.com]",
  },
  socialsCarousel: [
    {
      id: "github",
      label: "GitHub",
      value: "https://github.com/critheesh-cmyk",
      external: true,
    },
    {
      id: "linkedin",
      label: "LinkedIn",
      value: "https://www.linkedin.com/in/ritheesh-selvakumar-d",
      external: true,
    },
    {
      id: "email",
      label: "Email",
      value: "[critheesh@gmail.com]",
      external: false,
    },
  ],
  about: {
    heading: "ABOUT",
    paragraph:
      "I'm Ritheesh, a B.E. Computer Science student at Dr. NGP Institute of Technology who enjoys building IoT projects and web apps.",
    currentlyLearning: "Currently learning: [EDIT]",
  },
  projects: [
    {
      slug: "hero-workshop-service-tracker",
      index: "01",
      hudCode: "PROJECT_01",
      title: "Hero Workshop Service Tracker",
      description:
        "A service-tracking app that gives customers live updates about the status of their vehicle's service.",
      contribution:
        "Built with the help of AI tools. [EDIT: describe exactly which parts I designed, wrote and tested]",
      tech: ["[EDIT]"],
      year: "[EDIT]",
      status: "[EDIT]",
      link: "[ADD LINK]",
      screenshots: ["[ADD SCREENSHOT]", "[ADD SCREENSHOT]"],
    },
  ],
  educationSkills: {
    heading: "EDUCATION & SKILLS",
    education: {
      subheading: "Education",
      degree: "B.E. Computer Science Engineering",
      institution: "Dr. NGP Institute of Technology",
      year: "[EDIT]",
    },
    internship: {
      subheading: "Internship",
      role: "15-day internship at App Innovation Technologies Pvt Ltd, UI/UX development",
      dates: "[EDIT]",
    },
    certifications: {
      subheading: "Certifications",
      items: [
        "NPTEL, Introduction to IoT",
        "NPTEL, Introduction to Cloud Computing",
      ],
    },
    skills: {
      subheading: "Skills",
      groups: [
        { category: "Programming", items: ["Python", "JavaScript"] },
        { category: "Frontend", items: ["HTML", "CSS"] },
        { category: "Database", items: ["DBMS", "SQL"] },
        { category: "Tools", items: ["Git", "Android Studio"] },
      ],
    },
  },
  contact: {
    headingLines: ["LET'S CREATE", "SOMETHING DIFFERENT."],
    ctaLabel: "Connect on LinkedIn",
  },
  footer: {
    copyrightName: "Ritheesh",
    year: "2026",
  },
};
