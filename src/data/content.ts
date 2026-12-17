export type Language = 'en';

export interface ProjectItem {
  id: string;
  name: string;
  areaNumber: number;
  areaDisplay: string;
  summary: string;
  scopeTag: string;
}

export interface SiteContent {
  brandShort: string;
  brandFull: string;
  nav: {
    ptSlab: string;
    services: string;
    projects: string;
    process: string;
    about: string;
    contact: string;
  };
  langToggle: string;
  hero: {
    eyebrow: string;
    headline: string;
    stat: string;
    whatsappCta: string;
    projectsCta: string;
    cableHint: string;
  };
  ptSlab: {
    eyebrow: string;
    title: string;
    explanation: string;
    modes: {
      compare: string;
      rc: string;
      pt: string;
    };
    compareLabels: {
      rcTitle: string;
      rcNote: string;
      ptTitle: string;
      ptNote: string;
    };
    benefits: string[];
  };
  services: {
    eyebrow: string;
    title: string;
    cards: {
      index: string;
      title: string;
      description: string;
    }[];
    additionalTitle: string;
    additionalDescription: string;
  };
  projects: {
    eyebrow: string;
    title: string;
    illustrativeNote: string;
    unit: string;
    items: ProjectItem[];
  };
  process: {
    eyebrow: string;
    title: string;
    steps: {
      number: string;
      title: string;
    }[];
  };
  about: {
    eyebrow: string;
    title: string;
    intro: string;
    visionTitle: string;
    visionText: string;
    missionTitle: string;
    missionText: string;
    valuesTitle: string;
    values: string[];
    qualityTitle: string;
    qualityText: string;
  };
  contact: {
    eyebrow: string;
    title: string;
    subtitle: string;
    phoneLabel: string;
    landlineLabel: string;
    emailLabel: string;
    websiteLabel: string;
    locationLabel: string;
    locationValue: string;
    whatsappButton: string;
    profileButton: string;
    profileLocalLabel: string;
  };
  footer: {
    copyright: string;
  };
}

export const CONTENT: Record<Language, SiteContent> = {
  en: {
    brandShort: 'ONION PTS',
    brandFull: 'Onion Post Tension Solution',
    nav: {
      ptSlab: 'PT Slab',
      services: 'Services',
      projects: 'Projects',
      process: 'Process',
      about: 'About',
      contact: 'Contact',
    },
    langToggle: 'English',
    hero: {
      eyebrow: 'Alexandria, Egypt · Post-Tension Engineering',
      headline: 'Longer spans. Thinner slabs. Held by tension.',
      stat: '110,000 m² of post-tensioned slabs executed through 2026',
      whatsappCta: 'Contact us on WhatsApp',
      projectsCta: 'View projects',
      cableHint: 'Scroll to stress tendons · Hover any steel strand to inspect vibration',
    },
    ptSlab: {
      eyebrow: 'Structural Principle',
      title: 'What Is a Post-Tensioned Slab',
      explanation:
        'High-strength steel strands inside the concrete are stressed after casting, putting it in compression.',
      modes: {
        compare: 'Compare Both',
        rc: 'Conventional Slab',
        pt: 'PT Slab',
      },
      compareLabels: {
        rcTitle: 'Conventional Reinforced Concrete',
        rcNote: 'Deeper slab section with drop beams and dense rebar',
        ptTitle: 'Post-Tensioned Concrete Slab',
        ptNote: 'Thinner flat soffit compressed by parabolic steel tendons',
      },
      benefits: [
        'Thinner slabs with less concrete and steel, and fewer beams',
        'Longer spans with open, flexible layouts and lower floor-to-floor height',
        'Lower cost and faster construction',
      ],
    },
    services: {
      eyebrow: 'Integrated Scope',
      title: 'Engineering, Materials & Execution',
      cards: [
        {
          index: '01',
          title: 'Post-Tension Design',
          description:
            'Structural analysis using international codes and engineering software including ADAPT, tendon layout and calculations, slab-depth optimization, safety, durability and code compliance.',
        },
        {
          index: '02',
          title: 'Materials & Accessories',
          description:
            'High-strength PC strands, anchorages, wedges, ducts and accessories to international specifications.',
        },
        {
          index: '03',
          title: 'On-Site Execution',
          description:
            'Tendon layout and installation, stressing, quality control, technical records, safety procedures and documentation.',
        },
      ],
      additionalTitle: 'Additional Scope: Reinforced Concrete Works',
      additionalDescription:
        'Foundations, columns, beams and slabs to approved drawings, including reinforcement, formwork, casting and curing.',
    },
    projects: {
      eyebrow: 'Selected Projects, 2026',
      title: 'Executed Post-Tensioned Floor Area',
      illustrativeNote: '3D structural island models are illustrative.',
      unit: 'm²',
      items: [
        {
          id: 'park-mall',
          name: '99 Park Mall',
          areaNumber: 56000,
          areaDisplay: '56,000',
          scopeTag: 'PT Design & Full On-Site Execution',
          summary: 'About 56,000 m² built-up area. PT design and full on-site execution.',
        },
        {
          id: 'west-clay',
          name: 'West Clay',
          areaNumber: 25000,
          areaDisplay: '25,000',
          scopeTag: '25 Buildings · PT Execution',
          summary: '25 buildings, about 25,000 m². PT execution.',
        },
        {
          id: 'novara-towers',
          name: 'Novara Towers',
          areaNumber: 17000,
          areaDisplay: '17,000',
          scopeTag: '3 Towers · Full Structural & PT Scope',
          summary:
            'Three towers, about 17,000 m². Full structural design, PT design, materials and full execution.',
        },
        {
          id: 'themmar-factory',
          name: 'Themmar Factory',
          areaNumber: 12000,
          areaDisplay: '12,000',
          scopeTag: 'PT Design, Materials & Execution',
          summary: 'About 12,000 m². PT design, materials and execution.',
        },
      ],
    },
    process: {
      eyebrow: 'Delivery Sequence',
      title: 'Four Stages Along One Continuous System',
      steps: [
        {
          number: '01',
          title: 'Review architectural and structural drawings and project goals',
        },
        {
          number: '02',
          title: 'Design to codes and optimize slab depth',
        },
        {
          number: '03',
          title: 'Supply strands, wedges and ducts',
        },
        {
          number: '04',
          title: 'Install and stress tendons, inspect and document',
        },
      ],
    },
    about: {
      eyebrow: 'About Onion PTS',
      title: 'Engineering Precision From Design to Site Stressing',
      intro:
        'An engineering team delivering high-performance PT solutions from design through execution, for developers, consultants and contractors.',
      visionTitle: 'Vision',
      visionText:
        'To be a distinguished PT provider using advanced structural systems, reduced material consumption and sustainable construction.',
      missionTitle: 'Mission',
      missionText:
        'Integrated PT work, from engineering studies and design, through specialist materials, to site execution.',
      valuesTitle: 'Core Values',
      values: ['Professionalism', 'Integrity', 'Partnership', 'Innovation', 'Excellence'],
      qualityTitle: 'Quality & Safety',
      qualityText:
        'Tendon installation, stressing and inspection procedures, technical records, compliance with approved designs and specifications, and occupational safety practices.',
    },
    contact: {
      eyebrow: 'Master Anchorage',
      title: 'Start Your Structural Study',
      subtitle: 'Direct engineering communication for developers, consultants, and contractors.',
      phoneLabel: 'Phone & WhatsApp',
      landlineLabel: 'Landline',
      emailLabel: 'Email',
      websiteLabel: 'Website',
      locationLabel: 'Location',
      locationValue: 'Alexandria, Egypt',
      whatsappButton: 'Message on WhatsApp',
      profileButton: 'Company Profile PDF',
      profileLocalLabel: 'View Attached Profile PDF',
    },
    footer: {
      copyright: '© 2026 Onion Post Tension Solution.',
    },
  },
};