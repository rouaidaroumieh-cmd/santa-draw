/**
 * Daily engagement copy — riddles, quote votes, and calendar surprises.
 * Correct riddle answers live server-side only (`src/server/daily-engagement.ts`).
 */
import { DRAW_PLAN, getCalendarDays } from "@/lib/dates";

export type RiddleOption = { id: string; labelKey: string };

export type DailyRiddle = {
  date: string;
  questionKey: string;
  hintKey: string;
  options: RiddleOption[];
};

export type QuoteOption = { id: string; quoteKey: string; authorKey: string };

/** Fun one-liners for the home page only — not from Fun Lab votes. */
export type FestiveHomeQuote = { quoteKey: string; authorKey: string };

export type DailyQuotes = {
  date: string;
  introKey: string;
  quotes: QuoteOption[];
};

export type CalendarSurprise = {
  date: string;
  titleKey: string;
  bodyKey: string;
};

const RIDDLE_BODY: Omit<DailyRiddle, "date">[] = [
  {
    questionKey: "I have branches but no leaves, and I hold gifts with ease. What am I?",
    hintKey: "Look around the office in December.",
    options: [
      { id: "a", labelKey: "A coffee machine" },
      { id: "b", labelKey: "A Christmas tree" },
      { id: "c", labelKey: "A Wi-Fi router" },
      { id: "d", labelKey: "A scrum board" },
    ],
  },
  {
    questionKey: "I jingle when you walk but I am not a phone. Santa’s helpers wear me. What am I?",
    hintKey: "Check your feet or your desk selfie.",
    options: [
      { id: "a", labelKey: "Elf shoes or bells" },
      { id: "b", labelKey: "Laptop keys" },
      { id: "c", labelKey: "A stapler" },
      { id: "d", labelKey: "Headphones" },
    ],
  },
  {
    questionKey: "Unopened until the 25th, I hide little treasures. What am I?",
    hintKey: "Someone on the team always opens theirs early.",
    options: [
      { id: "a", labelKey: "A payroll file" },
      { id: "b", labelKey: "An Advent calendar" },
      { id: "c", labelKey: "A meeting invite" },
      { id: "d", labelKey: "A recycling bin" },
    ],
  },
  {
    questionKey: "I am red, green, or gold and I hang on a branch with a loop. What am I?",
    hintKey: "Not your badge lanyard — almost.",
    options: [
      { id: "a", labelKey: "A post-it" },
      { id: "b", labelKey: "A Christmas ornament" },
      { id: "c", labelKey: "A USB cable" },
      { id: "d", labelKey: "A mouse pad" },
    ],
  },
  {
    questionKey: "Children wait for me on rooftops; I land softly at night. What am I?",
    hintKey: "Think North Pole logistics.",
    options: [
      { id: "a", labelKey: "A drone delivery" },
      { id: "b", labelKey: "Santa’s sleigh" },
      { id: "c", labelKey: "The office elevator" },
      { id: "d", labelKey: "A paper plane" },
    ],
  },
  {
    questionKey: "I warm your hands in winter but I am not gloves. What am I?",
    hintKey: "The kitchen corner knows me well.",
    options: [
      { id: "a", labelKey: "A space heater" },
      { id: "b", labelKey: "Hot chocolate or mulled wine" },
      { id: "c", labelKey: "A projector" },
      { id: "d", labelKey: "A firewall" },
    ],
  },
  {
    questionKey: "I count down the days until Christmas, one door at a time. What am I?",
    hintKey: "Desk decoration season.",
    options: [
      { id: "a", labelKey: "A timesheet" },
      { id: "b", labelKey: "An Advent calendar" },
      { id: "c", labelKey: "A sprint burndown" },
      { id: "d", labelKey: "A parking meter" },
    ],
  },
  {
    questionKey: "I rhyme with “snow” and carollers love me. What am I?",
    hintKey: "Often drawn in chalk on windows.",
    options: [
      { id: "a", labelKey: "A snowflake" },
      { id: "b", labelKey: "A glow-worm" },
      { id: "c", labelKey: "A row boat" },
      { id: "d", labelKey: "A status quo" },
    ],
  },
  {
    questionKey: "I guide the reindeer through fog with my bright red glow. What am I?",
    hintKey: "Not the exit sign — warmer story.",
    options: [
      { id: "a", labelKey: "Rudolph’s nose" },
      { id: "b", labelKey: "The office neon" },
      { id: "c", labelKey: "A laser pointer" },
      { id: "d", labelKey: "A webcam light" },
    ],
  },
  {
    questionKey: "Crunchy, sweet, and often shaped like a little man. What am I?",
    hintKey: "Great with coffee breaks.",
    options: [
      { id: "a", labelKey: "A granola bar" },
      { id: "b", labelKey: "A gingerbread cookie" },
      { id: "c", labelKey: "A cucumber" },
      { id: "d", labelKey: "A SSD drive" },
    ],
  },
  {
    questionKey: "I freeze water into art and melt by noon. What am I?",
    hintKey: "Cold outside, pretty shapes.",
    options: [
      { id: "a", labelKey: "An icicle" },
      { id: "b", labelKey: "A Popsicle stick" },
      { id: "c", labelKey: "A screensaver" },
      { id: "d", labelKey: "A snow globe base" },
    ],
  },
  {
    questionKey: "Whispered at year-end, I carry hopes for the team. What am I?",
    hintKey: "You can also post me on the wish wall.",
    options: [
      { id: "a", labelKey: "A Jira ticket" },
      { id: "b", labelKey: "A Christmas wish" },
      { id: "c", labelKey: "A firewall rule" },
      { id: "d", labelKey: "A muted mic" },
    ],
  },
  {
    questionKey: "I wrap gifts but I am not paper alone — strip me and the present hides. What am I?",
    hintKey: "Rouaida’s tape challenge applies here.",
    options: [
      { id: "a", labelKey: "Gift wrap and ribbon" },
      { id: "b", labelKey: "An envelope" },
      { id: "c", labelKey: "A zip file" },
      { id: "d", labelKey: "A brown lunch bag" },
    ],
  },
  {
    questionKey: "Tiny, round, and I hang on trees — sometimes chocolate inside. What am I?",
    hintKey: "Not a bauble if you eat it.",
    options: [
      { id: "a", labelKey: "A chocolate ball or truffle ornament" },
      { id: "b", labelKey: "A marble" },
      { id: "c", labelKey: "A marble meeting room" },
      { id: "d", labelKey: "A rubber eraser" },
    ],
  },
  {
    questionKey: "I play the same songs every December and divide the office. Love me or hate me. What am I?",
    hintKey: "Someone blasts me at 8am.",
    options: [
      { id: "a", labelKey: "Christmas music" },
      { id: "b", labelKey: "Notification sounds" },
      { id: "c", labelKey: "Printer noise" },
      { id: "d", labelKey: "Keyboard ASMR" },
    ],
  },
  {
    questionKey: "I light up the darkest nights with a single flame or LED. What am I?",
    hintKey: "Elf workshops need me.",
    options: [
      { id: "a", labelKey: "A candle or fairy lights" },
      { id: "b", labelKey: "A monitor" },
      { id: "c", labelKey: "A laser printer" },
      { id: "d", labelKey: "A phone torch" },
    ],
  },
  {
    questionKey: "On the 25th I shout “Merry” and mean joy for all. What am I?",
    hintKey: "Two words, festive greeting.",
    options: [
      { id: "a", labelKey: "A stand-up reminder" },
      { id: "b", labelKey: "A Christmas greeting" },
      { id: "c", labelKey: "A merge request" },
      { id: "d", labelKey: "A calendar out-of-office" },
    ],
  },
];

export const FESTIVE_HOME_QUOTES: FestiveHomeQuote[] = [
  { quoteKey: "Santa checked the list — you’re on the Nice List for effort.", authorKey: "North Pole HR" },
  { quoteKey: "Today’s forecast: 60% tinsel, 40% coffee, 100% cheer.", authorKey: "Office weather elf" },
  { quoteKey: "Humming Christmas songs in meetings is officially encouraged. Volume: negotiable.", authorKey: "Fun Lab bylaws" },
  { quoteKey: "Reindeer also panic before deadlines. You’re in good company.", authorKey: "Rudolph (unofficial)" },
  { quoteKey: "Sparkly elf hats count as business casual in December.", authorKey: "Wardrobe committee" },
  { quoteKey: "The draw machine runs on magic, luck, and a very serious database.", authorKey: "Campaign engine" },
  { quoteKey: "Wrap like nobody’s watching. (Somebody probably is — that’s okay.)", authorKey: "Gift wrap desk" },
  { quoteKey: "Hot chocolate is a food group until the New Year.", authorKey: "Kitchen elves" },
  { quoteKey: "Your smile is today’s fairy lights — thank you for plugging in.", authorKey: "Team tinsel" },
  { quoteKey: "Secret Santa tip: the thought counts more than the Sellotape.", authorKey: "Workshop notice" },
  { quoteKey: "If you can read this, you survived another meeting. Merry almost-Christmas.", authorKey: "Calendar imp" },
  { quoteKey: "Kindness is the only wrapping paper that never rip.", authorKey: "Wish wall" },
  { quoteKey: "Snow outside optional. Warm hearts inside: mandatory.", authorKey: "Office radiator" },
  { quoteKey: "Today’s mission: one small kindness before lunch.", authorKey: "Advent quest log" },
  { quoteKey: "Elves don’t do perfection — they do joy. Copy them.", authorKey: "Quality elf" },
  { quoteKey: "You’re somebody’s reason to believe in office Christmas magic.", authorKey: "Anonymous reindeer" },
  { quoteKey: "The best gift is showing up with a good mood (and maybe cookies).", authorKey: "Break-room Santa" },
  { quoteKey: "Jingle bells fix 43% of problems. Science-ish.", authorKey: "Festive statistics bureau" },
  { quoteKey: "Pause, breathe, grin — the holidays are cheering for you.", authorKey: "Candy cane coach" },
  { quoteKey: "Today: be the person who says ‘thank you’ in the group chat.", authorKey: "Slack angel" },
  { quoteKey: "December rule: blame delays on the snow, not on each other.", authorKey: "Project North Pole" },
  { quoteKey: "Your desk counts as winter wonderland with one LED string.", authorKey: "Interior elf" },
  { quoteKey: "Naughty is a strong word. ‘Still learning’ sounds nicer.", authorKey: "Nice List appeals" },
  { quoteKey: "Share a compliment — it costs nothing and fits in any stocking.", authorKey: "Compliment corner" },
  { quoteKey: "Merry whatever you celebrate: joy, teamwork, and leftover cake.", authorKey: "The whole office" },
  { quoteKey: "The stars are the colleagues who bring snacks to meetings.", authorKey: "Snack Santa" },
  { quoteKey: "Believe in glitter. It gets everywhere, like hope.", authorKey: "Craft table" },
  { quoteKey: "Today’s vibe: cozy socks, brave emails, gentle laughs.", authorKey: "Winter Friday" },
  { quoteKey: "Someone’s Secret Santa is lucky to have you in the building.", authorKey: "Hunch" },
];

function hashDateString(date: string): number {
  let h = 2166136261;
  for (let i = 0; i < date.length; i++) {
    h ^= date.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Same quote for everyone on a given campaign day — picked at random from the festive pool. */
export function getFestiveHomeQuoteForDate(date: string): FestiveHomeQuote {
  if (!date || FESTIVE_HOME_QUOTES.length === 0) {
    return FESTIVE_HOME_QUOTES[0]!;
  }
  const idx = hashDateString(`${date}:festive-home-v1`) % FESTIVE_HOME_QUOTES.length;
  return FESTIVE_HOME_QUOTES[idx]!;
}

const QUOTE_BODY: Omit<DailyQuotes, "date">[] = [
  {
    introKey: "Which line fits our December mood best today?",
    quotes: [
      { id: "a", quoteKey: "Christmas is not a season. It is a feeling.", authorKey: "Edna Ferber" },
      { id: "b", quoteKey: "Gifts of time and love are surely the basic ingredients of a truly merry Christmas.", authorKey: "Peg Bracken" },
      { id: "c", quoteKey: "The best way to spread Christmas cheer is singing loud for all to hear.", authorKey: "Elf (film)" },
    ],
  },
  {
    introKey: "Pick the quote for a busy workday before the holidays.",
    quotes: [
      { id: "a", quoteKey: "Small deeds done are better than great deeds planned.", authorKey: "Peter Marshall" },
      { id: "b", quoteKey: "Kindness is always in season.", authorKey: "Unknown" },
      { id: "c", quoteKey: "Almost there — finish strong, then celebrate.", authorKey: "Office motto" },
    ],
  },
  {
    introKey: "Which one sounds like our open space today?",
    quotes: [
      { id: "a", quoteKey: "Alone we can do so little; together we can do so much.", authorKey: "Helen Keller" },
      { id: "b", quoteKey: "Teamwork makes the dream work.", authorKey: "John C. Maxwell" },
      { id: "c", quoteKey: "Many hands make light work — especially when wrapping gifts.", authorKey: "Proverb" },
    ],
  },
  {
    introKey: "Vote for the warmest thought.",
    quotes: [
      { id: "a", quoteKey: "No act of kindness, however small, is ever wasted.", authorKey: "Aesop" },
      { id: "b", quoteKey: "Where there is love there is life.", authorKey: "Mahatma Gandhi" },
      { id: "c", quoteKey: "Hot chocolate cures almost everything in December.", authorKey: "Fun Lab" },
    ],
  },
  {
    introKey: "Friday energy — which line wins?",
    quotes: [
      { id: "a", quoteKey: "Rest is not idleness. It is fuel.", authorKey: "Adapted from John Lubbock" },
      { id: "b", quoteKey: "Done is better than perfect — especially before the party.", authorKey: "Adapted proverb" },
      { id: "c", quoteKey: "Weekends are Santa’s coffee break.", authorKey: "Calendar page" },
    ],
  },
  {
    introKey: "Monday again — choose a spark.",
    quotes: [
      { id: "a", quoteKey: "The secret of getting ahead is getting started.", authorKey: "Mark Twain" },
      { id: "b", quoteKey: "Start where you are. Use what you have.", authorKey: "Arthur Ashe" },
      { id: "c", quoteKey: "Elf hat on, mood on.", authorKey: "Fun Lab challenge" },
    ],
  },
  {
    introKey: "Mid-campaign — which quote fits?",
    quotes: [
      { id: "a", quoteKey: "Luck is what happens when preparation meets opportunity.", authorKey: "Seneca" },
      { id: "b", quoteKey: "Joy multiplies when it is shared.", authorKey: "Unknown" },
      { id: "c", quoteKey: "Three draws in, still merry.", authorKey: "Draw machine" },
    ],
  },
  {
    introKey: "Pick a line for gift-giving season.",
    quotes: [
      { id: "a", quoteKey: "It’s not how much we give but how much love we put into giving.", authorKey: "Mother Teresa" },
      { id: "b", quoteKey: "The manner of giving is worth more than the gift.", authorKey: "Pierre Corneille" },
      { id: "c", quoteKey: "Tape is optional; thought is not.", authorKey: "Secret Santa tip" },
    ],
  },
  {
    introKey: "Which quote belongs on the wish wall?",
    quotes: [
      { id: "a", quoteKey: "Hope is the thing with feathers.", authorKey: "Emily Dickinson" },
      { id: "b", quoteKey: "We rise by lifting others.", authorKey: "Robert Ingersoll" },
      { id: "c", quoteKey: "May your coffee be strong and your meetings short.", authorKey: "Office classic" },
    ],
  },
  {
    introKey: "Choose today’s team vibe.",
    quotes: [
      { id: "a", quoteKey: "Nothing is impossible. The word itself says ‘I’m possible.’", authorKey: "Audrey Hepburn" },
      { id: "b", quoteKey: "Happiness is only real when shared.", authorKey: "Christopher McCandless (film)" },
      { id: "c", quoteKey: "Most likely to… finish the poll before lunch.", authorKey: "Fun Lab" },
    ],
  },
  {
    introKey: "Cozy day — vote.",
    quotes: [
      { id: "a", quoteKey: "Winter forms our character and brings out our best.", authorKey: "Terri Guillemets" },
      { id: "b", quoteKey: "Let us keep Christmas beautiful without a thought of greed.", authorKey: "Ann Garnett Schultz" },
      { id: "c", quoteKey: "Fairy lights fix 43% of problems.", authorKey: "Unofficial statistic" },
    ],
  },
  {
    introKey: "Almost holidays — which line?",
    quotes: [
      { id: "a", quoteKey: "Peace on earth will come to stay when we live Christmas every day.", authorKey: "Helen Steiner Rice" },
      { id: "b", quoteKey: "For it is in giving that we receive.", authorKey: "Francis of Assisi" },
      { id: "c", quoteKey: "One more sprint, then silence.", authorKey: "Dev calendar" },
    ],
  },
  {
    introKey: "Pick a motto for Secret Santa week.",
    quotes: [
      { id: "a", quoteKey: "The only gift is a portion of thyself.", authorKey: "Ralph Waldo Emerson" },
      { id: "b", quoteKey: "Think small, mean big.", authorKey: "Gift guide" },
      { id: "c", quoteKey: "Surprise > budget.", authorKey: "Fun Lab" },
    ],
  },
  {
    introKey: "Which quote cheers the draw winners?",
    quotes: [
      { id: "a", quoteKey: "Success is liking yourself, liking what you do, and liking how you do it.", authorKey: "Maya Angelou" },
      { id: "b", quoteKey: "Celebrate small wins.", authorKey: "Agile proverb" },
      { id: "c", quoteKey: "Today’s names are locked — celebrate kindly.", authorKey: "Campaign rules" },
    ],
  },
  {
    introKey: "Vote for the merriest line.",
    quotes: [
      { id: "a", quoteKey: "Christmas waves a magic wand over this world.", authorKey: "Norman Vincent Peale" },
      { id: "b", quoteKey: "There are some things money can’t buy. For everything else, there’s kindness.", authorKey: "Paraphrase" },
      { id: "c", quoteKey: "Ding ding ding — reel time!", authorKey: "Daily draw" },
    ],
  },
  {
    introKey: "Penultimate push — choose wisely.",
    quotes: [
      { id: "a", quoteKey: "It always seems impossible until it is done.", authorKey: "Nelson Mandela" },
      { id: "b", quoteKey: "Stay patient and trust your journey.", authorKey: "Unknown" },
      { id: "c", quoteKey: "Inbox zero is a Christmas miracle.", authorKey: "Office myth" },
    ],
  },
  {
    introKey: "Last working-day quote of the campaign.",
    quotes: [
      { id: "a", quoteKey: "The end of a thing is better than its beginning.", authorKey: "Ecclesiastes" },
      { id: "b", quoteKey: "Merry Christmas to all, and to all a good night.", authorKey: "Clement Clarke Moore" },
      { id: "c", quoteKey: "See you next year with fresh tinsel.", authorKey: "Team" },
    ],
  },
];

const SURPRISE_BODY: Omit<CalendarSurprise, "date">[] = [
  { titleKey: "Door 30 · Spark", bodyKey: "Mini-mission: say thanks to someone on the draw team today." },
  { titleKey: "Door 1 · North Star", bodyKey: "Fun fact: your campaign has 60 lucky picks across 17 working days." },
  { titleKey: "Door 2 · Riddle day", bodyKey: "Today’s riddle is live in Fun Lab — no peeking at your neighbour’s screen!" },
  { titleKey: "Door 3 · Quote club", bodyKey: "Read today’s festive quote on the home page — vote for favourites in Fun Lab if you like." },
  { titleKey: "Door 4 · Friday treat", bodyKey: "Bring-or-buy something small to share — or promise one for Monday." },
  { titleKey: "Door 5 · Saturday cocoa", bodyKey: "Weekend surprise: try a new hot drink recipe and share a photo Monday." },
  { titleKey: "Door 6 · Sunday lights", bodyKey: "Weekend surprise: pick your favourite festive photo from the gallery." },
  { titleKey: "Door 7 · Memory", bodyKey: "Challenge: beat your Memory Match score before the week ends." },
  { titleKey: "Door 8 · Elf eyes", bodyKey: "Play one round of Who is this elf? at lunch." },
  { titleKey: "Door 9 · Wish", bodyKey: "Add a wish on the wall if you have not yet this week." },
  { titleKey: "Door 10 · Pip", bodyKey: "Open Games and try Pip and the Silent Night for five minutes." },
  { titleKey: "Door 11 · Spotify", bodyKey: "Drop one Christmas track in chat — no judgement on taste." },
  { titleKey: "Door 12 · Secret", bodyKey: "Check Fun Lab for your light Secret Santa match if you opted in." },
  { titleKey: "Door 13 · Compliment", bodyKey: "Send a genuine compliment to three colleagues today." },
  { titleKey: "Door 14 · Saturday walk", bodyKey: "Weekend surprise: ten-minute walk, no phone — winter air optional." },
  { titleKey: "Door 15 · Sunday rest", bodyKey: "Weekend surprise: recharge — Monday’s draw needs sharp eyes." },
  { titleKey: "Door 16 · Gratitude", bodyKey: "React to two wishes on the wall with an emoji." },
  { titleKey: "Door 17 · Facts", bodyKey: "Finish your Christmas facts ballot in Fun Lab if you started it." },
  { titleKey: "Door 18 · Sack", bodyKey: "High score day: Santa’s sack game — one try at break time." },
  { titleKey: "Door 19 · Saturday bake", bodyKey: "Weekend surprise: cookies count even if they come from a shop." },
  { titleKey: "Door 20 · Sunday playlist", bodyKey: "Weekend surprise: build a 3-song micro-playlist for the office." },
  { titleKey: "Door 21 · Almost there", bodyKey: "Penultimate draw day — cheer for the names on the reel." },
  { titleKey: "Door 22 · Finale", bodyKey: "Last calendar door: group photo in elf gear before the holidays." },
];

export const DAILY_RIDDLES: DailyRiddle[] = DRAW_PLAN.map((row, i) => ({
  date: row.date,
  ...RIDDLE_BODY[i]!,
}));

export const DAILY_QUOTES: DailyQuotes[] = DRAW_PLAN.map((row, i) => ({
  date: row.date,
  ...QUOTE_BODY[i]!,
}));

export const CALENDAR_SURPRISES: CalendarSurprise[] = getCalendarDays().map((day, i) => ({
  date: day.date,
  ...SURPRISE_BODY[i]!,
}));

const RIDDLE_BY_DATE = new Map(DAILY_RIDDLES.map((r) => [r.date, r]));
const QUOTES_BY_DATE = new Map(DAILY_QUOTES.map((q) => [q.date, q]));
const SURPRISE_BY_DATE = new Map(CALENDAR_SURPRISES.map((s) => [s.date, s]));

export function getDailyRiddle(date: string): DailyRiddle | undefined {
  return RIDDLE_BY_DATE.get(date);
}

export function getDailyQuotes(date: string): DailyQuotes | undefined {
  return QUOTES_BY_DATE.get(date);
}

export function getCalendarSurprise(date: string): CalendarSurprise | undefined {
  return SURPRISE_BY_DATE.get(date);
}

export function isDrawDay(date: string): boolean {
  return RIDDLE_BY_DATE.has(date);
}