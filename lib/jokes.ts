export type JokeCategory = {
  slug: string;
  name: string;
  description: string;
  mark: string;
};

export type Joke = {
  slug: string;
  setup: string;
  punchline: string;
  category: string;
  category_label?: string;
  featured?: boolean;
  keywords?: string[];
  rating?: number;
  vote_count?: number;
};

export const categories: JokeCategory[] = [
  {
    slug: "dad-jokes",
    name: "Dad jokes",
    description: "So corny they’re brilliant.",
    mark: "D",
  },
  {
    slug: "work",
    name: "Work",
    description: "A little office relief.",
    mark: "W",
  },
  {
    slug: "technology",
    name: "Technology",
    description: "For humans and their devices.",
    mark: "T",
  },
  {
    slug: "animals",
    name: "Animals",
    description: "The funny side of the wild.",
    mark: "A",
  },
  {
    slug: "food",
    name: "Food",
    description: "A tasty little punchline.",
    mark: "F",
  },
  {
    slug: "everyday-life",
    name: "Everyday life",
    description: "The small things get us.",
    mark: "E",
  },
];

// Keep jokes in one shared collection so the website and future apps can use the same content model.
export const jokes: Joke[] = [
  {
    slug: "calendar-has-a-day-off",
    setup: "Why did the calendar apply for a day off?",
    punchline: "Its days were numbered.",
    category: "everyday-life",
    featured: true,
  },
  {
    slug: "meeting-about-meetings",
    setup: "My team held a meeting about having fewer meetings.",
    punchline:
      "It could have been an email. It was, in fact, an email about the meeting.",
    category: "work",
    featured: true,
  },
  {
    slug: "wifi-took-a-break",
    setup: "Our Wi-Fi took a break this morning.",
    punchline: "The whole house had to talk to each other. They seem nice.",
    category: "technology",
    featured: true,
  },
  {
    slug: "dog-learned-fetch",
    setup: "I taught my dog to fetch the newspaper.",
    punchline:
      "Now he brings me the neighbour’s. He’s very good at networking.",
    category: "animals",
    featured: true,
  },
  {
    slug: "bread-made-a-point",
    setup: "The bread started giving advice at breakfast.",
    punchline:
      "It had a lot of good points, but I thought it was a little crusty.",
    category: "food",
    featured: true,
  },
  {
    slug: "elevator-small-talk",
    setup: "I tried making small talk with the elevator.",
    punchline: "It kept bringing the conversation down.",
    category: "everyday-life",
    featured: true,
  },
  {
    slug: "printer-needs-a-break",
    setup: "The office printer said it needed a break.",
    punchline: "I told it to take a page from the calendar.",
    category: "work",
    featured: true,
  },
  {
    slug: "phone-wants-space",
    setup: "My phone says it needs more space.",
    punchline: "I deleted a few photos. Now it wants a bigger room.",
    category: "technology",
    featured: true,
  },
  {
    slug: "owl-study-group",
    setup: "Why did the owl join a study group?",
    punchline: "It wanted to improve its hoo-manities.",
    category: "animals",
    featured: true,
  },
  {
    slug: "soup-kept-a-secret",
    setup: "Why did the soup keep its secret to itself?",
    punchline: "It didn’t want to spill the beans.",
    category: "food",
    featured: true,
  },
  {
    slug: "bicycle-is-tired",
    setup: "Why did the bicycle lie down after the race?",
    punchline: "It was two-tired.",
    category: "dad-jokes",
    featured: true,
  },
  {
    slug: "book-about-glue",
    setup: "I started reading a book about glue.",
    punchline: "I can’t put it down.",
    category: "dad-jokes",
    featured: true,
  },
];

export function getCategory(slug: string) {
  return categories.find((category) => category.slug === slug);
}

export function getJoke(slug: string) {
  return jokes.find((joke) => joke.slug === slug);
}

export function getJokesForCategory(slug: string) {
  return jokes.filter((joke) => joke.category === slug);
}

export function categoryName(slug: string) {
  return getCategory(slug)?.name ?? "Jokes";
}
