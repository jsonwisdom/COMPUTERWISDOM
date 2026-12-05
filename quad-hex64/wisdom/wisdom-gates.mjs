export function wisdomGate(event) {
  switch(event.lesson) {
    case "W001": return event.hasSourceDigest === true && event.digestBeforeExecution === true;
    case "W002": return event.promote !== true || (event.claimSupport === true && event.sourceArtifact === true && event.scopeVerification === true);
    case "W003": return event.claimExhaustive !== true || (event.mode === "direct" && event.executed === 256 && event.distinct === 256 && event.independentlyChecked === true);
    case "W004": return event.claimDurable !== true || (event.versionedDurableStore === true && event.readback === true);
    case "W005": return event.lane === event.executionLane && typeof event.lane === "string" && event.shamirChecked === true;
    case "W006": return event.discipline === "mathematics" ? event.validDeduction === true : event.scopeVerification === true;
    case "W007": return event.cancelled !== true || (event.retries === 0 && event.newRetrievals === 0);
    default: return false;
  }
}
export const controls = [
  {
    "event": {
      "lesson": "W001",
      "hasSourceDigest": true,
      "digestBeforeExecution": true
    },
    "expected": true
  },
  {
    "event": {
      "lesson": "W001",
      "hasSourceDigest": true,
      "digestBeforeExecution": false
    },
    "expected": false
  },
  {
    "event": {
      "lesson": "W002",
      "promote": true,
      "claimSupport": true,
      "sourceArtifact": true,
      "scopeVerification": true
    },
    "expected": true
  },
  {
    "event": {
      "lesson": "W002",
      "promote": true,
      "claimSupport": true,
      "sourceArtifact": false,
      "scopeVerification": true
    },
    "expected": false
  },
  {
    "event": {
      "lesson": "W003",
      "claimExhaustive": true,
      "mode": "direct",
      "executed": 256,
      "distinct": 256,
      "independentlyChecked": true
    },
    "expected": true
  },
  {
    "event": {
      "lesson": "W003",
      "claimExhaustive": true,
      "mode": "hash",
      "executed": 256,
      "distinct": 160,
      "independentlyChecked": true
    },
    "expected": false
  },
  {
    "event": {
      "lesson": "W004",
      "claimDurable": true,
      "versionedDurableStore": true,
      "readback": true
    },
    "expected": true
  },
  {
    "event": {
      "lesson": "W004",
      "claimDurable": true,
      "versionedDurableStore": false,
      "readback": true
    },
    "expected": false
  },
  {
    "event": {
      "lesson": "W005",
      "lane": "SILICON",
      "executionLane": "SILICON",
      "shamirChecked": true
    },
    "expected": true
  },
  {
    "event": {
      "lesson": "W005",
      "lane": "SILICON",
      "executionLane": "LIBRARIAN",
      "shamirChecked": false
    },
    "expected": false
  },
  {
    "event": {
      "lesson": "W006",
      "discipline": "mathematics",
      "validDeduction": true
    },
    "expected": true
  },
  {
    "event": {
      "lesson": "W006",
      "discipline": "mathematics",
      "validDeduction": false,
      "scopeVerification": true
    },
    "expected": false
  },
  {
    "event": {
      "lesson": "W007",
      "cancelled": true,
      "retries": 0,
      "newRetrievals": 0
    },
    "expected": true
  },
  {
    "event": {
      "lesson": "W007",
      "cancelled": true,
      "retries": 1,
      "newRetrievals": 1
    },
    "expected": false
  },
  {
    "event": {
      "lesson": "UNKNOWN"
    },
    "expected": false
  }
];
export function replay(){return controls.map(c=>({...c,actual:wisdomGate(c.event),pass:wisdomGate(c.event)===c.expected}));}
