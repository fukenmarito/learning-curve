/** Invented people and stories for the local sandbox. None of this is real. */
export const PEOPLE: { username: string; name: string; bio: string; instagram?: string; startedLine: string }[] = [
  { username: "lena_k", name: "Lena K.", bio: "Lisbon. Learned to surf at 31 and still bad at it, happily.", startedLine: "Started at 31" },
  { username: "tomas_r", name: "Tomás R.", bio: "Moved from Bogotá to Berlin in 2021. Cook, badly; snowboard, worse.", instagram: "tomas.r", startedLine: "Started at 27" },
  { username: "mina", name: "Mina", bio: "Skated as a kid, came back at 34. Knees disagree.", startedLine: "Started at 12" },
  { username: "jake_h", name: "Jake H.", bio: "Two winters in Hokkaido. Mostly falling.", startedLine: "Started at 19" },
  { username: "aisha_b", name: "Aisha B.", bio: "Learned to cook from YouTube and my grandmother, in that order.", instagram: "aisha.cooks", startedLine: "Started at 22" },
  { username: "ren", name: "Ren", bio: "Left Osaka for Melbourne. Three years. Still here.", startedLine: "Started at 25" },
  { username: "sofia_m", name: "Sofia M.", bio: "Surf, swim, repeat. Ericeira.", startedLine: "Started at 16" },
  { username: "dev_p", name: "Dev P.", bio: "Learned everything late. Surfing at 40, cooking at 41.", startedLine: "Started at 40" },
  { username: "chloe", name: "Chloé", bio: "Skate, draw, repeat.", instagram: "chloe.skates", startedLine: "Started at 23" },
  { username: "marcus_w", name: "Marcus W.", bio: "Snowboard instructor for two seasons. Learned the hard way first.", startedLine: "Started at 14" },
  { username: "ines", name: "Inês", bio: "Pasta, then everything else.", startedLine: "Started at 29" },
  { username: "yuki_t", name: "Yuki T.", bio: "Moved twice. Learned the second time.", startedLine: "Started at 33" },
];

type At = "start" | "low" | "wall" | "click" | "late";

export const STORIES: Record<string, { at: At; text: string }[]> = {
  surfing: [
    { at: "start", text: "First day I stood up on the whitewater for maybe two seconds and screamed. Nobody told me the next six months would be paddling in circles." },
    { at: "low", text: "Month two. I'd paddle out, get pushed back, paddle out, get pushed back. Went home and sat in the car for twenty minutes. Nearly sold the board." },
    { at: "wall", text: "The wall for me was reading the wave. I could stand, I could turn a little, but I kept picking the wrong ones. Everyone around me seemed to just know." },
    { at: "wall", text: "Plateaued for most of a year. What got me through was going with someone worse than me. Teaching her the basics reminded me how far I'd come." },
    { at: "click", text: "Then one morning the wave did the thing, and I was on the open face, and time slowed down. I remember exactly which beach, which hour, what the light was like." },
    { at: "click", text: "It clicked when I stopped trying to look good and started trying to feel the board. Sounds like a poster. It's true though." },
    { at: "late", text: "Four years in. I'm not good. But the ocean is a different place now, I can read it the way you read a face." },
    { at: "late", text: "The thing nobody tells you: it never stops being humbling. I still get skunked. I just mind less." },
  ],
  snowboarding: [
    { at: "start", text: "Day one: caught an edge, hit the back of my head, lay there looking at the sky thinking this is a stupid sport. Day three: hooked." },
    { at: "low", text: "The lifts. Nobody warned me about the lifts. Falling off every single one with a queue of people watching." },
    { at: "wall", text: "Linking turns took me way longer than the videos promised. I could do heelside all day and then just freeze on the toe edge." },
    { at: "click", text: "Second season, a powder day, and suddenly my body did it without me. Floating. I laughed out loud the whole way down." },
    { at: "late", text: "Ten years in. The thing that changed is I now go for the weather and the people, the riding is just the excuse." },
  ],
  skateboarding: [
    { at: "start", text: "Pushed around the car park for a week before I dared to go anywhere with people. Mongo-footed, obviously." },
    { at: "low", text: "Month three. Still no ollie. Watched a nine-year-old land one on her first try. Went home." },
    { at: "wall", text: "The ollie plateau is real. I probably tried two thousand times. The video that helped was about where to look, not where to put your feet." },
    { at: "wall", text: "The wall for me was fear, not technique. Dropping in off a small ramp took me a month of standing at the top." },
    { at: "click", text: "Landed my first clean kickflip at 34 in an empty car park at 11pm and did a lap of honour on my own." },
    { at: "late", text: "Six years. Not good, not trying to be. Skating is the only time my brain is quiet." },
  ],
  cooking: [
    { at: "start", text: "Burnt rice. Burnt the pan. Set off the smoke alarm twice in one week. My flatmate bought me a timer as a joke." },
    { at: "low", text: "Followed a recipe to the letter and it was still bad. That's the low point: doing everything right and getting nothing back." },
    { at: "wall", text: "Could follow recipes but couldn't cook. The jump from 'instructions' to 'I know what this needs' took about a year." },
    { at: "click", text: "Tasted the sauce, knew it needed acid, added lemon, and it was right. I didn't look anything up. That was the day." },
    { at: "click", text: "Cooked for eight people without a recipe and nobody got food poisoning. Framed the shopping list." },
    { at: "late", text: "Three years. Now it's how I decompress. Chopping onions is meditation with a side of dinner." },
  ],
  "moving-to-a-new-country": [
    { at: "start", text: "First two weeks felt like a holiday. Everything was charming, even the bureaucracy. That did not last." },
    { at: "low", text: "Month three. The appointment for the residence permit was in four months. I didn't know anyone. I called my mum and cried in a supermarket." },
    { at: "low", text: "The lowest point was realising my friends back home had stopped asking when I'd visit. Life moves on without you. That's the deal." },
    { at: "wall", text: "The language wall. I could order coffee and fill in forms, but I couldn't be funny. Being not-funny for a year is lonely." },
    { at: "wall", text: "Everyone talks about the first month. Nobody talks about month eight, when the novelty is gone and the loneliness hasn't." },
    { at: "click", text: "Someone made a joke in the queue and I got it, and I laughed, and I made one back. On the walk home I realised I lived here." },
    { at: "click", text: "The click was getting a text from a local friend that didn't need a translation app. Tiny thing. Changed everything." },
    { at: "late", text: "Four years. Going 'home' now feels like visiting. Both places are home and neither is. You make peace with it." },
  ],
  sex: [
    { at: "start", text: "Everyone pretends they knew what they were doing. I didn't, and the pretending was the worst bit." },
    { at: "low", text: "The anxious stretch. Worrying about doing it right instead of being there. It took a patient person to get me out of my head." },
    { at: "wall", text: "The wall was talking. Actually saying what I wanted. Took me years to learn that the awkward conversation is the skill." },
    { at: "click", text: "It got good when it got funny. When we could laugh in the middle of it, everything else got easier." },
    { at: "late", text: "Ten years in. It's less about technique and more about attention. Nobody tells you that at 19." },
  ],
};

export const REPLIES = [
  "This is exactly it. Same for me, almost to the month.",
  "Reading this a year later and it helps. Thank you.",
  "The part about going with someone worse than you is so true.",
  "Saving this. I'm right at that point now.",
  "Needed to read this today.",
  "Ha. I also sat in the car. Twice.",
  "How long did the plateau last for you?",
  "Same beach, probably. Small world.",
];
