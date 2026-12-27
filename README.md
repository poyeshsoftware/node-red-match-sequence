# Match Sequence for Node-RED

A scorekeeper taps Submit twice. A tablet reconnects and sends the third result before the second. A projector still needs to show the last reliable score. This node keeps a separate ordered ledger per match and sends accepted results, data problems and harmless retries down three different wires. A broken feed for one table leaves the others running.

## Try it with a real flow

Download the package archive from [Releases](https://github.com/poyeshsoftware/node-red-match-sequence/releases), install it in your Node-RED user directory with `npm install /path/to/the-package.tgz` and restart Node-RED. Import [scoreboard.json](examples/scoreboard.json), deploy it and open the Debug sidebar. The inject buttons are deliberately out of order.

1. Click **1 · A scores 2** twice. A has two points. The second message goes to Retry.
2. Click **3 · A scores 3**. Review shows `gap` and an expected sequence of 2. The earlier score still stands.
3. Click **2 · B scores 1**, then replay **3 · A scores 3**. The first output now shows 5–1, with A the winner.
4. Send result 3 once more. Even after the match ends, a recent identical event is acknowledged as a duplicate.

The flow uses inject and debug nodes. No broker, database, external API or credentials are required.

## Wire contract

The input `msg.payload` is an object. The node retains the original payload, topic and correlation fields and adds `msg.matchSequence`. Connect only the first output to anything that records a win or sends a notification.

~~~json
{"match":"club.17","seq":1,"side":"A","points":2,"target":5}
~~~

- `match` is a case-sensitive identifier up to 64 characters. Begin with a letter or digit and use letters, digits, dot, underscore or hyphen.
- `seq` starts at 1 for every independent match. Increment once per result and preserve the original number during retries.
- `side` is A or B. `points` is the award for this result, never the running total. `target` is constant for that match. All numeric fields must be positive integers up to one million.

Output one includes `a`, `b`, `remainingA`, `remainingB`, `target`, `match`, `seq` and `winner`. Overshoots are kept and remaining distances stop at zero. Winner is null until a side reaches the target.

Output two contains a reason for review. A gap requires an earlier result. A conflict reuses a known sequence with a different side or amount. Stale events have fallen outside the last 32 accepted results. A changed target, bad fields or new results after a win also require review. The node never buffers a future result. Replay it from the source once the gap has been repaired.

Output three handles duplicates and a successful retirement. Send `{"op":"forget","match":"final","seq":3}` only from a trusted source after archiving a completed match. The sequence must equal its last accepted result. Reusing an identifier after retirement permits old traffic to look new, so prefer a fresh match ID.

## A practical scoring convention

For a club playing [backgammon](https://boardgammon.com/) on Boardgammon, the accepted value of the cube matters. A gammon at two awards four points. Emit one event for four points. Four separate one-point messages would invent three game boundaries and make replay harder. Calculate the award upstream. This node handles ordering and totals without trying to judge the rules of the sport.

## Restarts and capacity

The default limit is 128 tracked matches, including finished ones. At capacity a new ID goes to review. Old entries are never silently evicted. The node needs a synchronous Node-RED context store. Memory context resets on restart. File storage can lag recent events. Keep an authoritative event log for recovery and avoid multiple writers or load-balanced replicas for a single ID. An in-memory acknowledgement alone cannot guarantee durable delivery.

## Verify the build

With Node.js 24 run `npm ci` followed by `npm test`. The suite checks serialized state, retries, malformed events, a bounded history, capacity and a real Node-RED test flow with a listener on each output. No live match data is included. Report bugs with a minimal sequence of anonymous payloads and the expected output numbers.
