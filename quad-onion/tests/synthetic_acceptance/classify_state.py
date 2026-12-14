"""Bounded synthetic classifier. No recursion, network, or external writes."""
from collections import Counter
from itertools import product
import json

ORDER = ('REJECT', 'CONFLICT', 'HOLD', 'PASS')

def classify_state(states):
    if not isinstance(states, (tuple, list)) or len(states) != 8:
        return 'HOLD'
    if any(not isinstance(s, str) or s not in ORDER for s in states):
        return 'HOLD'
    return next(s for s in ORDER if s in states)

def verify():
    counts, conflict_first = Counter(), Counter()
    mismatches = reversal_mismatches = changed = total = 0
    for states in product(ORDER, repeat=8):
        fwd = classify_state(states)
        rev = classify_state(states[::-1])
        # Independent numeric severity oracle.
        oracle = ORDER[min(map(ORDER.index, states))]
        other = next(s for s in ('CONFLICT','REJECT','HOLD','PASS') if s in states)
        counts[fwd] += 1
        conflict_first[other] += 1
        mismatches += fwd != oracle
        reversal_mismatches += fwd != rev
        changed += fwd != other
        total += 1
    expected = dict(zip(ORDER, (4**8-3**8, 3**8-2**8, 2**8-1, 1)))
    assert total == 4**8 and counts == expected
    assert mismatches == reversal_mismatches == 0
    assert conflict_first == {'REJECT':6305,'CONFLICT':58975,'HOLD':255,'PASS':1}
    assert changed == 4**8 - 2*3**8 + 2**8
    fixtures = [([], 'HOLD'), (['PASS']*7,'HOLD'), (['PASS']*9,'HOLD'),
                (['PASS']*7+['UNKNOWN'],'HOLD'), (['PASS']*7+[None],'HOLD'),
                (['PASS']*7+[[]],'HOLD'), (None,'HOLD'), ('PASS','HOLD'),
                (['PASS']*8,'PASS'), (['REJECT','CONFLICT']+['PASS']*6,'REJECT')]
    for state, want in fixtures:
        assert classify_state(state)==want, (state,want)
    return {'states':total,'counts':dict(counts),'conflict_first_counts':dict(conflict_first),
            'precedence_changes':changed,'oracle_mismatches':mismatches,
            'reversal_mismatches':reversal_mismatches,'regressions_passed':len(fixtures),
            'scope':'synthetic only; production HOLD; authority false'}

if __name__ == '__main__':
    print(json.dumps(verify(), indent=2))
