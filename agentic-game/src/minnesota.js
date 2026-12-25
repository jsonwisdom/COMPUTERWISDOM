// Minnesota Gopher Math challenge pack — educational, not a real-world verifier.
// All supplied figures are explicitly illustrative learning fixtures.
import { NON_CANONICAL_NOTICE } from './engine.js';

export const MINNESOTA_GAME_VERSION = '001';
export const COUNTY_COUNT = 87;
export const DOMAIN_COUNT = 6;
export const LEVEL_COUNT = 4;
export const DESIGN_CAPACITY = COUNTY_COUNT * DOMAIN_COUNT * LEVEL_COUNT;

const CHALLENGES = Object.freeze([
  {
    id: 'MN-001', domain: 'Civics', level: 1, county: 'Stearns',
    prompt: 'A pretend county has 400 eligible voters and 300 cast ballots. What is turnout as a percent?',
    answer: 75, unit: '%', explanation: '300 / 400 × 100 = 75%. Eligible voters, not total population, is the denominator.',
    trap: 'Using all residents instead of eligible voters.',
  },
  {
    id: 'MN-002', domain: 'Education', level: 1, county: 'Stearns',
    prompt: 'A pretend class has 24 students; 18 completed the lesson. What percentage completed it?',
    answer: 75, unit: '%', explanation: '18 / 24 × 100 = 75%. Completion is not proof of mastery.',
    trap: 'Treating participation as demonstrated understanding.',
  },
  {
    id: 'MN-003', domain: 'Energy', level: 2, county: 'Stearns',
    prompt: 'A pretend grid produces 200 MWh; 60 MWh is renewable. What percent is renewable?',
    answer: 30, unit: '%', explanation: '60 / 200 × 100 = 30%. Generation and consumption are different denominators.',
    trap: 'Switching electricity produced with electricity used.',
  },
  {
    id: 'MN-004', domain: 'Healthcare', level: 2, county: 'Stearns',
    prompt: 'In a pretend survey of 1,000 people, 46 report no insurance. What is the uninsured percentage?',
    answer: 4.6, unit: '%', explanation: '46 / 1,000 × 100 = 4.6%. This is a synthetic sample, not a Minnesota estimate.',
    trap: 'Calling an illustrative sample an observed county rate.',
  },
  {
    id: 'MN-005', domain: 'Banking', level: 3, county: 'Stearns',
    prompt: 'A pretend county has 8 banks and 2 credit unions. What percent of these 10 institutions are credit unions?',
    answer: 20, unit: '%', explanation: '2 / (8 + 2) × 100 = 20%. Counts do not measure deposit balances.',
    trap: 'Treating number of institutions as share of deposits.',
  },
  {
    id: 'MN-006', domain: 'Transportation', level: 3, county: 'Stearns',
    prompt: 'A pretend road network has 15 road miles with 30 lane-miles. How many lanes per road mile on average?',
    answer: 2, unit: 'lanes/road-mile', explanation: '30 / 15 = 2. Lane-miles and centerline miles are different measures.',
    trap: 'Using lane-miles as if they were centerline miles.',
  },
  {
    id: 'MN-007', domain: 'Civics', level: 4, county: 'Minnesota',
    prompt: 'A hypothetical undirected graph contains 87 counties and 222 shared-border edges. What is its mean degree?',
    answer: 444 / 87, unit: 'neighbors', explanation: 'Handshake lemma: 2 × 222 / 87 ≈ 5.1034. Graph structure alone does not establish border length.',
    trap: 'Dividing 222 by 87 without accounting for two endpoints.',
  },
]);

export function listMinnesotaChallenges() {
  return CHALLENGES.map(({answer, ...publicFields}) => ({...publicFields}));
}

export function getMinnesotaChallenge(id) {
  return CHALLENGES.find(c => c.id === id) ?? null;
}

export function gradeMinnesotaAnswer(id, candidate) {
  const challenge = getMinnesotaChallenge(id);
  if (!challenge) throw new Error('Unknown challenge ID');
  return gradeMinnesotaChallenge(challenge, candidate);
}

export function gradeMinnesotaChallenge(challenge, candidate) {
  if (!challenge || !Number.isFinite(challenge.answer)) throw new Error('Invalid practice challenge');
  if (candidate === null || candidate === undefined || String(candidate).trim() === '') {
    return {correct:false, status:'INVALID_ANSWER', wisdomPoints:0, notice:NON_CANONICAL_NOTICE};
  }
  const parsed = Number(candidate);
  if (!Number.isFinite(parsed)) {
    return {correct:false, status:'INVALID_ANSWER', wisdomPoints:0, notice:NON_CANONICAL_NOTICE};
  }
  const correct = Math.abs(parsed - challenge.answer) <= Math.max(1e-6, Math.abs(challenge.answer)*1e-4);
  return {
    correct, status:correct?'PRACTICE_CORRECT':'PRACTICE_INCORRECT',
    wisdomPoints:correct?5:2,
    answer:challenge.answer, unit:challenge.unit,
    explanation:challenge.explanation, trap:challenge.trap,
    provenance:'SYNTHETIC_PRACTICE_ONLY', authority:false, qualified:false,
    notice:NON_CANONICAL_NOTICE
  };
}

export function minnesotaDesignProgress() {
  return { counties:COUNTY_COUNT, domains:DOMAIN_COUNT, levels:LEVEL_COUNT,
    capacity:DESIGN_CAPACITY, practiceChallenges:CHALLENGES.length,
    qualifiedCartridges:0, qualifiedCountBasis:'NOT_MEASURED_BY_GAME',
    note:'Design capacity and challenge count are not verified county-level evidence coverage.' };
}
