// The word list for Ladder Rush: common four-letter English words, written out by hand
// and pruned to one connected ladder graph, so every word can reach every other word
// by changing one letter at a time. Many words share three letters, so short ladders
// exist between most pairs.
export const WORDS = (
  'back bake ball band bank bare bark barn base bath bear been beer bell belt bend bent best bike bill bite blew blow boat boil bold bolt bomb bond bone book boot bore born boss both bowl bulk bull bump burn cake calm came camp cane cape card care cart case cash cast cave cell cent chap char chat chin chip chop cite city clad clam clan clap claw clay coal coat code coil coin cold colt comb come cone cook cool cope copy cord core corn cost cozy crab crew crib crop crow cube cult cure curl cute damp dare dark dart dash data date dead deaf deal dear deck deed deep deer desk dial dice died diet dime dine ding dirt dish dive dock doll dome done doom door dose dove drag draw drew drip drop duck dude dull dump dust earl earn east easy face fact fade fail fair fall fame fare farm fast fate fear feat feed feel feet fell felt file fill film find fine fire firm fish fist five flag flap flat flea fled flee flex flip flow foam fold folk fond food fool foot ford fore fork form fort foul four free fuel full fund gain game gate gave gear gift give glad goal goat gold golf gone good grab gray grid grin grip grit grow grub hair half hall halt hand hang hard harm harp hate have head heal hear heat heel held hell help herb herd here hero hide hill hint hire hive hold hole holy home hood hook hope horn hose host hour hunt hurt jail join jump june just keen keep kick kill kind king kiss kite knee knew knit knot know lack lake lamp land lane last late lead leaf lean left lend lens less life lift like line link list live load loan lock lone long look lord lose loss lost loud love luck lung made mail main make male mall mark mask mass mate math meal mean meat meet melt mend menu mere mess mild mile milk mill mind mine mint miss mist mode mold mole mood moon more most moth move mule muse must mute nail name near neat neck need nest next nice nine none noon nose note pack page pain pair pale palm park part pass past path peak pick pile pink pipe pity plan play poem poet pole pond pool poor port pose post pour pray pull pump pure race rail rain rank rare rate read real rear rent rest rice rich ride ring rise risk road rock role roll roof room root rope rose rude rule safe sail sale salt same sand save seal seat seed seek seem sell send ship shoe shop shot show shut sick side silk sing sink site size slim slip slow snap snow soap sock soft soil song soon sort soul soup spot step stop sure swim tail take tale talk tall tank tape task team tear tell tent term test text than that them then they thin this thus tide tidy tile till time tiny tire told tone tool tour trap tray tree trip true tube tune turn twin type unit vary vast verb very vote wake walk wall warm warn wash wave weak wear week well west what when wide wife wild will wind wine wing wipe wire wise wish with wolf wood wool word work wrap yard year yell your zone'
).split(/\s+/).filter(Boolean);

export const WORD_SET = new Set(WORDS);

/** True when `word` is in the list. */
export function isWord(word) {
  return WORD_SET.has(word);
}

/** True when the two four-letter words differ in exactly one position. */
export function oneAway(a, b) {
  if (a.length !== 4 || b.length !== 4) return false;
  let diffs = 0;
  for (let i = 0; i < 4; i += 1) if (a[i] !== b[i]) diffs += 1;
  return diffs === 1;
}

/** Breadth-first shortest path of ladder steps from `from` to `to`; null when unreachable. */
export function shortestPath(from, to) {
  if (from === to) return [from];
  const prev = new Map([[from, null]]);
  const queue = [from];
  while (queue.length > 0) {
    const cur = queue.shift();
    for (const w of WORDS) {
      if (!prev.has(w) && oneAway(cur, w)) {
        prev.set(w, cur);
        if (w === to) {
          const path = [to];
          let node = to;
          while (prev.get(node) !== null) {
            node = prev.get(node);
            path.unshift(node);
          }
          return path;
        }
        queue.push(w);
      }
    }
  }
  return null;
}

/**
 * Pick a puzzle for a seeded run: a random start word, then a target at ladder
 * distance 4 to 6 from it, so the climb takes a handful of good guesses.
 */
export function pickPuzzle(rng) {
  for (let attempt = 0; attempt < 200; attempt += 1) {
    const start = WORDS[Math.floor(rng() * WORDS.length)];
    // Breadth-first out to distance 6 and collect the words at distance 4-6.
    const dist = new Map([[start, 0]]);
    const queue = [start];
    const far = [];
    while (queue.length > 0) {
      const cur = queue.shift();
      const d = dist.get(cur);
      if (d >= 6) continue;
      for (const w of WORDS) {
        if (!dist.has(w) && oneAway(cur, w)) {
          dist.set(w, d + 1);
          if (d + 1 >= 4) far.push(w);
          queue.push(w);
        }
      }
    }
    if (far.length > 0) return { start, target: far[Math.floor(rng() * far.length)] };
  }
  return { start: 'cold', target: 'warm' };
}
