export type SectionId = 'hero' | 'about' | 'interests' | 'contact';

export interface NavItem {
  id: SectionId;
  label: string;
}

export type InterestAccent = 'olive' | 'burgundy' | 'steel' | 'copper';

export interface InterestItem {
  id: string;
  index: string;
  accent: InterestAccent;
  categoryLabel: string;
  heading: string;
  shortDescription: string;
  longDescription: string[];
  relatedTopics: string[];
  graphicAlt: string;
  graphicCaption: string;
}

export interface ContactChannel {
  id: string;
  label: string;
  displayValue: string;
  href: string;
  actionType: 'email' | 'external';
  placeholderNote: string;
}

export const SITE_CONTENT = {
  owner: {
    fullName: 'Md. Ibtisum Mahin',
    displayName: 'Md. Ibtisum Mahin.',
    closingStatement:
      'An ongoing collection of interests, ideas and explorations.',
  },

  microcopy: {
    exploreInterest: 'EXPLORE INTEREST ↗',
    collapseInterest: 'CLOSE NOTE',
    contactCta: 'START A CONVERSATION ↗',
    backToTop: 'RETURN TO TOP ↑',
    navigationLabel: 'EXPLORE',
  },

  navigation: [
    { id: 'hero', label: 'Home' },
    { id: 'about', label: 'About' },
    { id: 'interests', label: 'Interests' },
    { id: 'contact', label: 'Contact' },
  ] as NavItem[],

  hero: {
    introLabel: 'A PERSONAL SPACE · 2026',
    mainHeading: 'Md. Ibtisum Mahin.',
    tagline: 'Curiosity, without boundaries.',
    description:
      "Exploring ideas, understanding systems and discovering what's possible.",
    scrollIndicator: 'TAKE A MOMENT · EXPLORE ↓',
    graphicCaption: 'A STUDY IN LIGHT AND STRUCTURE.',
  },

  about: {
    sectionLabel: 'THE PERSON BEHIND THE PAGE',
    heading: 'A little about me.',
    paragraphs: [
      'I have always been drawn to understanding how things work — from the structures that shape our cities to the systems that move the global economy.',
      'My interests span engineering, technology, economics and the many intersections between them. I enjoy exploring ideas, questioning conventional approaches and discovering connections between seemingly unrelated fields.',
      "I don't believe curiosity needs to follow a particular direction. Some interests become pursuits, others remain questions, and occasionally one leads somewhere entirely unexpected.",
      'This is a small space to bring together those interests, ideas and explorations.',
    ],
    graphicCaption: 'THE GEOMETRY OF POSSIBILITY.',
  },

  interests: {
    sectionLabel: 'THINGS THAT CAPTURE MY ATTENTION',
    heading: 'Different fields. Shared curiosity.',
    intro:
      'An assortment of interests connected by a common thread: the desire to understand how things work, why they matter and what they make possible.',
    items: [
      {
        id: 'engineering-infrastructure',
        index: '01',
        accent: 'olive',
        categoryLabel: 'ENGINEERING & INFRASTRUCTURE',
        heading: 'Building the foundations of tomorrow.',
        shortDescription:
          'The structures, systems and technologies that shape our physical world.',
        longDescription: [
          "Engineering is where imagination meets physical reality. I'm fascinated by the scale, complexity and ingenuity behind the infrastructure that supports modern civilisation.",
          'From bridges and transportation networks to energy systems and industrial facilities, I find particular interest in how engineering principles translate into structures and systems that shape the world around us.',
        ],
        relatedTopics: [
          'Civil engineering',
          'Mechanical engineering',
          'Energy systems',
          'Transportation infrastructure',
          'Industrial development',
          'Structural design',
        ],
        graphicAlt:
          'Abstract structural line diagram of cable-stayed pylons, tension arrays, and architectural grid geometry.',
        graphicCaption: 'STRUCTURES THAT SHAPE OUR WORLD.',
      },
      {
        id: 'economics-global-finance',
        index: '02',
        accent: 'burgundy',
        categoryLabel: 'ECONOMICS & GLOBAL FINANCE',
        heading: 'Understanding the systems behind the numbers.',
        shortDescription:
          'Understanding markets, money and the interconnected global economy.',
        longDescription: [
          'Economics offers a fascinating perspective on how the world operates. Markets, international trade, capital flows and financial institutions are all interconnected parts of a much larger system.',
          "I'm particularly interested in the relationship between economic decisions and their effects on industries, nations and international relations.",
        ],
        relatedTopics: [
          'Macroeconomics',
          'International trade',
          'Global finance',
          'Quantitative finance',
          'Financial markets',
          'Economic development',
        ],
        graphicAlt:
          'Abstract economic curve composition combining harmonic trajectories, equilibrium nodes, and vertical numerical matrices.',
        graphicCaption: 'THE SYSTEMS BEHIND THE NUMBERS.',
      },
      {
        id: 'technology-computing',
        index: '03',
        accent: 'steel',
        categoryLabel: 'TECHNOLOGY & COMPUTING',
        heading: "Exploring the boundaries of what's possible.",
        shortDescription:
          'Exploring the tools and ideas transforming modern life.',
        longDescription: [
          "Technology has an extraordinary ability to reshape what people can accomplish. I'm interested in computing, artificial intelligence, hardware and the engineering that makes modern technology possible.",
          'I enjoy exploring how different components and systems work together, from the physical architecture of computers to the software and algorithms running on them.',
        ],
        relatedTopics: [
          'Computer hardware',
          'Software development',
          'Artificial intelligence',
          'Computing architecture',
          'Emerging technologies',
          'Digital systems',
        ],
        graphicAlt:
          'Generative computing architecture diagram with orthogonal circuit traces, silicon lattice, and geometric particle matrix.',
        graphicCaption: 'BEYOND THE SURFACE OF TECHNOLOGY.',
      },
      {
        id: 'automobiles-design',
        index: '04',
        accent: 'copper',
        categoryLabel: 'AUTOMOBILES & DESIGN',
        heading: 'Where engineering meets expression.',
        shortDescription:
          'An appreciation for engineering, performance and design.',
        longDescription: [
          'Automobiles represent an interesting intersection of engineering, industrial design and performance.',
          "I'm drawn to the mechanical ingenuity behind different vehicles, the evolution of automotive engineering and the design decisions that give each era its character.",
          "From understated classics to ambitious modern engineering, there's always something worth appreciating beyond the exterior.",
        ],
        relatedTopics: [
          'Automotive engineering',
          'Automotive history',
          'Industrial design',
          'Mechanical systems',
          'Performance engineering',
          'Automotive aesthetics',
        ],
        graphicAlt:
          'Abstract kinetic automotive diagram featuring rotational mechanical wheels, aerodynamic spline curves, and precision dial arcs.',
        graphicCaption: 'THE BEAUTY OF MECHANICAL PRECISION.',
      },
    ] as InterestItem[],
  },

  contact: {
    sectionLabel: 'OPEN TO INTERESTING CONVERSATIONS',
    heading: 'There is always something more to discover.',
    description:
      'Ideas are better when shared. If something here caught your interest, feel free to reach out.',
    channels: [
      {
        id: 'email',
        label: 'EMAIL',
        displayValue: 'mahin.mamaiu@gmail.com',
        href: 'mailto:mahin.mamaiu@gmail.com',
        actionType: 'email',
        placeholderNote: 'Set your email address in src/data/content.ts',
      },
      {
        id: 'instagram',
        label: 'INSTAGRAM',
        displayValue: '@freaky_mahin',
        href: 'https://www.instagram.com/freaky_mahin?dmpr=MTZiNWk5bWlxeG93bA==',
        actionType: 'external',
        placeholderNote: 'Set your Instagram URL in src/data/content.ts',
      },
      {
        id: 'discord',
        label: 'DISCORD',
        displayValue: 'Discord Profile',
        href: 'https://discord.com/users/1285627306710405245',
        actionType: 'external',
        placeholderNote: 'Set your Discord URL in src/data/content.ts',
      },
    ] as ContactChannel[],
  },
} as const;
