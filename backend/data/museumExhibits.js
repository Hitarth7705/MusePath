const exhibits = [
  // ========================================
  // ANCIENT HISTORY
  // ========================================

  {
    code: "MP-101",
    title: "Egyptian Sarcophagus",
    subtitle: "Journey into the afterlife",
    era: "Ancient Egypt",
    category: "Ancient History",
    location: "Gallery A - Ancient Civilizations",
    duration: 6,
    image: "/images/egyptian-sarcophagus.jpg",
    description:
      "Discover the elaborate burial traditions of ancient Egypt through decorated sarcophagi.",
    story:
      "Ancient Egyptians believed that death marked the beginning of another journey. Sarcophagi protected the deceased and were often decorated with religious symbols, inscriptions and images associated with the afterlife.",
    audioText:
      "Welcome to the Egyptian Sarcophagus exhibit. Discover how ancient Egyptian beliefs shaped burial rituals and the preparation for eternal life.",
    highlights: [
      "Ancient burial traditions",
      "Hieroglyphic inscriptions",
      "Beliefs about the afterlife",
      "Decorative craftsmanship",
    ],
    featured: true,
  },

  {
    code: "MP-102",
    title: "Rosetta Stone",
    subtitle: "The key to ancient languages",
    era: "196 BCE",
    category: "Ancient History",
    location: "Gallery A - Ancient Civilizations",
    duration: 5,
    image: "/images/rosetta-stone.jpg",
    description:
      "Explore the inscription that helped scholars decipher Egyptian hieroglyphs.",
    story:
      "Discovered in 1799, the Rosetta Stone contains a decree written in Egyptian hieroglyphs, Demotic script and Ancient Greek. Comparing these scripts helped scholars understand ancient Egyptian writing.",
    audioText:
      "The Rosetta Stone transformed our understanding of ancient Egypt by providing a connection between three different scripts.",
    highlights: [
      "Three ancient scripts",
      "Discovered in 1799",
      "Decipherment of hieroglyphs",
      "Historical linguistic breakthrough",
    ],
    featured: false,
  },

  {
    code: "MP-103",
    title: "Ancient Roman Coins",
    subtitle: "Currency of an empire",
    era: "Roman Civilization",
    category: "Ancient History",
    location: "Gallery A - Ancient Civilizations",
    duration: 4,
    image: "/images/roman-coins.jpg",
    description:
      "Discover the economic and political history of Rome through its ancient currency.",
    story:
      "Roman coins were used for trade, taxation and communication. Portraits of emperors and symbolic designs helped spread political messages throughout the empire.",
    audioText:
      "These coins reveal how ancient Romans traded goods and communicated the authority of their rulers.",
    highlights: [
      "Imperial portraits",
      "Ancient trade",
      "Metal craftsmanship",
      "Roman economy",
    ],
    featured: false,
  },

  // ========================================
  // MODERN ART
  // ========================================

  {
    code: "MP-104",
    title: "Abstract Expressions",
    subtitle: "Art beyond representation",
    era: "20th Century",
    category: "Modern Art",
    location: "Gallery B - Modern Art",
    duration: 5,
    image: "/images/abstract-art.jpg",
    description:
      "Explore emotion, movement and imagination through abstract artistic expression.",
    story:
      "Abstract artists challenged traditional representation by experimenting with color, shape, texture and composition. Their work encouraged viewers to interpret art through personal experience.",
    audioText:
      "Observe the colors and shapes in this collection. Abstract art invites you to discover meaning through your own imagination.",
    highlights: [
      "Expressive colors",
      "Abstract composition",
      "Creative interpretation",
      "Modern artistic techniques",
    ],
    featured: true,
  },

  {
    code: "MP-105",
    title: "Cubism Collection",
    subtitle: "A new perspective",
    era: "Early 20th Century",
    category: "Modern Art",
    location: "Gallery B - Modern Art",
    duration: 5,
    image: "/images/cubism-art.jpg",
    description:
      "Discover an artistic movement that transformed the representation of objects and space.",
    story:
      "Cubism emerged in the early twentieth century through artists including Pablo Picasso and Georges Braque. Objects were represented through fragmented forms and multiple perspectives.",
    audioText:
      "Cubism encourages us to view familiar objects from several perspectives at the same time.",
    highlights: [
      "Geometric shapes",
      "Multiple perspectives",
      "Fragmented composition",
      "Modern art history",
    ],
    featured: false,
  },

  {
    code: "MP-106",
    title: "Contemporary Sculpture",
    subtitle: "Creativity in three dimensions",
    era: "Contemporary Period",
    category: "Modern Art",
    location: "Gallery B - Modern Art",
    duration: 6,
    image: "/images/contemporary-sculpture.jpg",
    description:
      "Experience modern sculptural forms created using diverse materials and techniques.",
    story:
      "Contemporary sculpture explores relationships between objects, space and viewers. Artists experiment with metal, glass, wood and unconventional materials to communicate ideas.",
    audioText:
      "Explore how contemporary sculptors transform ordinary materials into extraordinary artistic experiences.",
    highlights: [
      "Innovative materials",
      "Three-dimensional art",
      "Spatial composition",
      "Contemporary creativity",
    ],
    featured: false,
  },

  // ========================================
  // INDIAN HERITAGE
  // ========================================

  {
    code: "MP-107",
    title: "Indus Valley Seal",
    subtitle: "Secrets of an ancient civilization",
    era: "2600–1900 BCE",
    category: "Indian Heritage",
    location: "Gallery C - Indian Heritage",
    duration: 6,
    image: "/images/indus-valley-seal.jpg",
    description:
      "Discover the seals and symbols of the Indus Valley Civilization.",
    story:
      "Indus Valley seals often feature animals and short inscriptions. They provide evidence of craftsmanship, trade and communication in one of the world's earliest urban civilizations. The Indus script remains undeciphered.",
    audioText:
      "These ancient seals offer fascinating clues about the lives and traditions of the Indus Valley Civilization.",
    highlights: [
      "Ancient urban civilization",
      "Undeciphered script",
      "Trade and craftsmanship",
      "Archaeological discoveries",
    ],
    featured: true,
  },

  {
    code: "MP-108",
    title: "Chola Bronze Sculpture",
    subtitle: "The beauty of sacred craftsmanship",
    era: "Chola Period",
    category: "Indian Heritage",
    location: "Gallery C - Indian Heritage",
    duration: 7,
    image: "/images/chola-bronze.jpg",
    description:
      "Explore the remarkable bronze sculpture traditions of southern India.",
    story:
      "Chola artisans produced sophisticated bronze sculptures using lost-wax casting techniques. These works often represented Hindu deities and played important roles in religious traditions.",
    audioText:
      "Chola bronze sculptures demonstrate the extraordinary artistic and technical achievements of medieval southern India.",
    highlights: [
      "Lost-wax casting",
      "South Indian heritage",
      "Religious symbolism",
      "Bronze craftsmanship",
    ],
    featured: false,
  },

  {
    code: "MP-109",
    title: "Mughal Miniature Painting",
    subtitle: "Stories in extraordinary detail",
    era: "16th–18th Century",
    category: "Indian Heritage",
    location: "Gallery C - Indian Heritage",
    duration: 5,
    image: "/images/mughal-painting.jpg",
    description:
      "Discover detailed paintings inspired by court life, nature and historical events.",
    story:
      "Mughal miniature paintings combined Persian and Indian artistic traditions. Artists documented royal ceremonies, landscapes, portraits and everyday life using intricate details and carefully prepared pigments.",
    audioText:
      "Look closely at the fine details and vibrant colors that characterize Mughal miniature paintings.",
    highlights: [
      "Intricate brushwork",
      "Royal court traditions",
      "Persian and Indian influences",
      "Historical storytelling",
    ],
    featured: false,
  },

  // ========================================
  // NATURAL HISTORY
  // ========================================

  {
    code: "MP-110",
    title: "Dinosaur Fossils",
    subtitle: "Giants of the prehistoric world",
    era: "Mesozoic Era",
    category: "Natural History",
    location: "Gallery D - Natural History",
    duration: 8,
    image: "/images/dinosaur-fossils.jpg",
    description:
      "Explore fossil evidence of dinosaurs that lived millions of years ago.",
    story:
      "Fossilized bones, teeth and footprints help paleontologists understand prehistoric ecosystems. Non-avian dinosaurs disappeared approximately 66 million years ago, while birds represent a surviving dinosaur lineage.",
    audioText:
      "Travel millions of years into the past and discover the remarkable creatures that once inhabited our planet.",
    highlights: [
      "Prehistoric ecosystems",
      "Fossil formation",
      "Dinosaur evolution",
      "Paleontological research",
    ],
    featured: true,
  },

  {
    code: "MP-111",
    title: "Ammonite Fossil",
    subtitle: "Treasures of ancient oceans",
    era: "Prehistoric Period",
    category: "Natural History",
    location: "Gallery D - Natural History",
    duration: 4,
    image: "/images/ammonite-fossil.jpg",
    description:
      "Discover the spiral-shaped remains of extinct marine animals.",
    story:
      "Ammonites were marine mollusks with distinctive chambered shells. Their fossils help scientists identify geological periods and understand ancient marine environments.",
    audioText:
      "The spiral shell of an ammonite provides a fascinating record of life in ancient oceans.",
    highlights: [
      "Spiral shell structure",
      "Marine evolution",
      "Geological dating",
      "Ancient oceans",
    ],
    featured: false,
  },

  {
    code: "MP-112",
    title: "Mineral Collection",
    subtitle: "Earth's hidden treasures",
    era: "Geological History",
    category: "Natural History",
    location: "Gallery D - Natural History",
    duration: 5,
    image: "/images/mineral-collection.jpg",
    description:
      "Explore the colors, structures and properties of naturally occurring minerals.",
    story:
      "Minerals form through geological processes involving heat, pressure, crystallization and chemical reactions. Their properties help scientists understand the composition and history of Earth.",
    audioText:
      "Discover how natural geological processes create the remarkable colors and shapes found in minerals.",
    highlights: [
      "Crystal structures",
      "Geological processes",
      "Natural gemstones",
      "Mineral identification",
    ],
    featured: false,
  },

  // ========================================
  // SCIENCE AND TECHNOLOGY
  // ========================================

  {
    code: "MP-113",
    title: "Early Telescope",
    subtitle: "Looking beyond the visible",
    era: "17th Century",
    category: "Science & Technology",
    location: "Gallery E - Scientific Innovation",
    duration: 6,
    image: "/images/early-telescope.jpg",
    description:
      "Discover how optical instruments transformed humanity's understanding of the universe.",
    story:
      "Early telescopes enabled astronomers to observe distant celestial objects. Galileo improved existing telescope designs and used them to study the Moon, Jupiter and other astronomical objects.",
    audioText:
      "The telescope opened a new chapter in scientific discovery by allowing humanity to observe distant worlds.",
    highlights: [
      "Optical lenses",
      "Galileo's observations",
      "Astronomical discoveries",
      "Scientific revolution",
    ],
    featured: true,
  },

  {
    code: "MP-114",
    title: "Steam Engine Model",
    subtitle: "Powering the Industrial Revolution",
    era: "18th–19th Century",
    category: "Science & Technology",
    location: "Gallery E - Scientific Innovation",
    duration: 6,
    image: "/images/steam-engine.jpg",
    description:
      "Explore the technology that transformed manufacturing and transportation.",
    story:
      "Steam engines converted thermal energy into mechanical motion. Improvements in steam technology supported factories, railways and industrial development.",
    audioText:
      "Discover how steam power changed the way people worked, traveled and produced goods.",
    highlights: [
      "Mechanical engineering",
      "Industrial Revolution",
      "Energy conversion",
      "Transportation history",
    ],
    featured: false,
  },

  {
    code: "MP-115",
    title: "Vintage Computing",
    subtitle: "The beginning of the digital age",
    era: "20th Century",
    category: "Science & Technology",
    location: "Gallery E - Scientific Innovation",
    duration: 7,
    image: "/images/vintage-computer.jpg",
    description:
      "Discover the evolution of computing from early electronic machines to personal computers.",
    story:
      "Early electronic computers occupied large spaces and performed specialized calculations. Advances in transistors, integrated circuits and microprocessors eventually made personal computing possible.",
    audioText:
      "Explore the technological milestones that transformed enormous computing machines into everyday digital devices.",
    highlights: [
      "Early electronic computers",
      "Microprocessors",
      "Digital innovation",
      "Personal computing",
    ],
    featured: false,
  },

  // ========================================
  // WORLD CULTURE
  // ========================================

  {
    code: "MP-116",
    title: "Japanese Samurai Armour",
    subtitle: "Tradition, protection and craftsmanship",
    era: "Historical Japan",
    category: "World Culture",
    location: "Gallery F - World Cultures",
    duration: 6,
    image: "/images/samurai-armour.jpg",
    description:
      "Discover the craftsmanship and cultural significance of historical Japanese armour.",
    story:
      "Samurai armour combined practical protection with artistic decoration. Its construction reflected developments in Japanese craftsmanship, social traditions and military history.",
    audioText:
      "Explore the detailed craftsmanship and cultural symbolism found in traditional Japanese armour.",
    highlights: [
      "Japanese craftsmanship",
      "Historical traditions",
      "Decorative design",
      "Cultural symbolism",
    ],
    featured: true,
  },

  {
    code: "MP-117",
    title: "African Ceremonial Masks",
    subtitle: "Art, identity and tradition",
    era: "Various Historical Periods",
    category: "World Culture",
    location: "Gallery F - World Cultures",
    duration: 5,
    image: "/images/african-masks.jpg",
    description:
      "Explore mask-making traditions from diverse African communities.",
    story:
      "Different African communities have developed distinctive mask-making traditions. Masks may be associated with ceremonies, performances, spiritual beliefs and community identities, depending on their cultural context.",
    audioText:
      "Discover how masks can communicate cultural identity, artistic expression and community traditions.",
    highlights: [
      "Cultural diversity",
      "Traditional craftsmanship",
      "Ceremonial significance",
      "Artistic symbolism",
    ],
    featured: false,
  },

  {
    code: "MP-118",
    title: "Chinese Porcelain",
    subtitle: "The elegance of ceramic art",
    era: "Imperial China",
    category: "World Culture",
    location: "Gallery F - World Cultures",
    duration: 5,
    image: "/images/chinese-porcelain.jpg",
    description:
      "Discover the refined ceramic traditions that influenced artistic craftsmanship around the world.",
    story:
      "Chinese porcelain became internationally admired for its strength, delicate appearance and decorative designs. Ceramic trade connected China with communities across Asia, Europe and beyond.",
    audioText:
      "Observe the delicate patterns and refined craftsmanship that made Chinese porcelain internationally celebrated.",
    highlights: [
      "Ceramic craftsmanship",
      "Decorative patterns",
      "International trade",
      "Chinese artistic heritage",
    ],
    featured: false,
  },

  // ========================================
  // SCULPTURE
  // ========================================

  {
    code: "MP-119",
    title: "Renaissance Marble Sculpture",
    subtitle: "The revival of classical beauty",
    era: "15th–16th Century",
    category: "Sculpture",
    location: "Gallery G - Sculpture",
    duration: 6,
    image: "/images/renaissance-sculpture.jpg",
    description:
      "Explore Renaissance sculpture and its emphasis on anatomy, balance and expression.",
    story:
      "Renaissance sculptors studied classical art and human anatomy to create realistic and expressive figures. Marble became an important medium for demonstrating technical skill and artistic vision.",
    audioText:
      "Discover how Renaissance artists transformed solid marble into expressive representations of the human form.",
    highlights: [
      "Marble craftsmanship",
      "Human anatomy",
      "Classical influences",
      "Renaissance creativity",
    ],
    featured: true,
  },

  {
    code: "MP-120",
    title: "Ancient Greek Statue",
    subtitle: "Harmony and human form",
    era: "Classical Greece",
    category: "Sculpture",
    location: "Gallery G - Sculpture",
    duration: 5,
    image: "/images/greek-statue.jpg",
    description:
      "Explore classical Greek approaches to proportion, movement and artistic expression.",
    story:
      "Greek sculptors developed sophisticated techniques for representing the human body. Their approaches to balance and proportion influenced artistic traditions for centuries.",
    audioText:
      "Observe the balance, posture and proportions that characterize classical Greek sculpture.",
    highlights: [
      "Classical proportions",
      "Human movement",
      "Greek artistic traditions",
      "Historical influence",
    ],
    featured: false,
  },

  {
    code: "MP-121",
    title: "Buddhist Sculpture",
    subtitle: "Art of peace and reflection",
    era: "Various Historical Periods",
    category: "Sculpture",
    location: "Gallery G - Sculpture",
    duration: 6,
    image: "/images/buddhist-sculpture.jpg",
    description:
      "Discover sculptural traditions associated with Buddhist teachings and cultural heritage.",
    story:
      "Buddhist sculptures developed across many regions of Asia. Their gestures, postures and symbolic details often communicate teachings associated with compassion, wisdom and spiritual reflection.",
    audioText:
      "Explore the gestures and expressions that communicate meaning through Buddhist artistic traditions.",
    highlights: [
      "Symbolic gestures",
      "Spiritual traditions",
      "Asian artistic heritage",
      "Cultural craftsmanship",
    ],
    featured: false,
  },

  // ========================================
  // ASTRONOMY
  // ========================================

  {
    code: "MP-122",
    title: "Lunar Exploration",
    subtitle: "Humanity's journey to the Moon",
    era: "Space Age",
    category: "Astronomy",
    location: "Gallery H - Space and Astronomy",
    duration: 8,
    image: "/images/lunar-exploration.jpg",
    description:
      "Discover the scientific achievements behind human and robotic exploration of the Moon.",
    story:
      "Lunar missions expanded scientific understanding of Earth's natural satellite. Apollo 11 achieved the first crewed Moon landing in 1969, while subsequent missions collected samples and conducted experiments.",
    audioText:
      "Travel beyond Earth and discover the scientific achievements that made lunar exploration possible.",
    highlights: [
      "Apollo missions",
      "Moon landing in 1969",
      "Lunar geology",
      "Space exploration",
    ],
    featured: true,
  },

  {
    code: "MP-123",
    title: "Solar System Model",
    subtitle: "Our cosmic neighborhood",
    era: "Modern Astronomy",
    category: "Astronomy",
    location: "Gallery H - Space and Astronomy",
    duration: 7,
    image: "/images/solar-system.jpg",
    description:
      "Explore the Sun, eight planets and other objects that form our solar system.",
    story:
      "The solar system formed approximately 4.6 billion years ago. Gravity shapes the movement of planets, moons, asteroids and comets around the Sun.",
    audioText:
      "Discover the planets of our solar system and learn how gravity connects our cosmic neighborhood.",
    highlights: [
      "Eight planets",
      "Planetary orbits",
      "Solar system formation",
      "Gravity and motion",
    ],
    featured: false,
  },

  {
    code: "MP-124",
    title: "Ancient Astronomical Instruments",
    subtitle: "Measuring the heavens",
    era: "Ancient and Medieval Periods",
    category: "Astronomy",
    location: "Gallery H - Space and Astronomy",
    duration: 6,
    image: "/images/astronomical-instruments.jpg",
    description:
      "Discover historical instruments used to observe celestial objects and measure time.",
    story:
      "Astronomical instruments such as astrolabes and sundials helped people study celestial movement, estimate time and support navigation. Their development combined mathematics, observation and craftsmanship.",
    audioText:
      "Explore how early astronomers used ingenious instruments to understand the movement of celestial objects.",
    highlights: [
      "Astrolabes",
      "Sundials",
      "Celestial navigation",
      "Historical astronomy",
    ],
    featured: false,
  },
];

export default exhibits;