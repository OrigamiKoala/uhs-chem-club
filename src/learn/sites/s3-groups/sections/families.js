/**
 * Section 1, Recognizing the Groups. Share of each carbonyl that has taken up water when dissolved in it, from K = 2280, 1.06 and 0.001
 * (Clayden, Organic Chemistry, ch. 6). The scent molecule is HICC, sold as Lyral; the medicine is propafenone (PubChem 91604 and 4932).
 * The charge map is off where carbonyls with different neighbors are compared: its rule is built on electronegativity and says nothing about
 * how carbon neighbors lower a carbonyl's energy.
 */
const D = 'drawing';

export default {
  id: 'families',
  stages: [
    {
      idea: 'family', title: 'Two Carbonyls, One Chain', kind: 'pick', touch: ['atom'], one: true, cloud: false,
      lead: [
        { text: 'Atoms joined in the same way react in the same way. Such a set of atoms is a functional group, or a group for short. You have met three: the $\\ce{OH}$ of an alcohol, the amine, and the carboxylic acid.', mols: { a: 'CCO', b: 'CCN', c: 'CC(=O)O' }, stack: true, cloud: false },
        { text: 'A carbonyl carbon has two more bonds, and what they go to decides the group. If one or both go to hydrogen, the molecule is an **aldehyde**, $\\smiles{*C=O}$.', mols: { m: 'CC(C)C=O' }, cloud: false },
        { text: 'If both go to carbon, the molecule is a **ketone**, $\\smiles{*C(*)=O}$.', mols: { m: 'CCC(=O)CC' }, cloud: false }
      ],
      mols: { a: 'CC(=O)CCC=O' },
      prompt: 'This molecule holds one aldehyde and one ketone. Which carbon belongs to the aldehyde?',
      answer: { sites: ['a.C5'] },
      misses: [
        { when: { site: 'a.C2' }, msg: 'That is a carbonyl carbon, but both of its other bonds go to carbon.' },
        { when: p => /^a\.O/.test(p.sites[0]), msg: 'That is an oxygen. Tap the carbon it is joined to, if that is the one you mean.' },
        { when: p => /h\d+$/.test(p.sites[0]), msg: 'That is a hydrogen. The question asks for a carbon.' },
        { when: p => /^a\.C[134]$/.test(p.sites[0]), msg: 'That carbon has only single bonds, so it is not part of a carbonyl.' }
      ],
      hints: ['Look for the two carbons with a double bond to oxygen.', 'Compare what else each of them is joined to.', 'The carbon of an aldehyde holds a hydrogen, and the carbon of a ketone does not.'],
      reward: { text: 'This carbonyl carbon holds a hydrogen, so its group is an aldehyde. The other sits between two carbons, so it is a ketone.' },
      slips: [{ payload: { sites: ['a.C2'] } }, { payload: { sites: ['a.C4'] } }, { payload: { sites: ['a.O2'] } }]
    },
    {
      idea: 'family', title: 'Rings Count Too', kind: 'pick', touch: ['molecule'], stack: true, cloud: false,
      mols: { a: 'O=CC1CCCCC1', b: 'O=C1CCCC(C)C1', c: 'CC(C)C(=O)CC' },
      prompt: 'Tap every ketone.',
      answer: { sites: ['b.O1', 'c.C1'] },
      misses: [
        { when: { site: 'a.O1' }, msg: 'One molecule you marked has a hydrogen on its carbonyl carbon.' },
        { when: p => p.sites.length < 2, msg: 'That one is a ketone, but it is not the only one. Check the bonds of the other carbonyl carbons.' }
      ],
      hints: ['Look at the carbonyl carbon of each molecule.', 'Compare the two other bonds it makes in each.', 'A carbon in a ring has a carbon on each side of it, just as one in a chain does.'],
      reward: { text: 'In both, the carbonyl carbon sits between two carbons. Being part of a ring makes no difference. The third has a hydrogen there.' },
      slips: [{ payload: { sites: ['c.C1'] } }, { payload: { sites: ['a.O1', 'b.O1', 'c.C1'] } }, { payload: { sites: ['a.O1'] } }]
    },
    {
      idea: 'family', title: 'One Formula, Three Groups', kind: 'pick', touch: ['molecule'], one: true, stack: true, cloud: false,
      mols: { a: 'CC(=O)CO', b: 'CC(O)C=O', c: 'CCC(=O)O' },
      prompt: 'These isomers all hold a carbonyl and an $\\ce{OH}$. Which one is a carboxylic acid?',
      answer: { sites: ['c.C1'] },
      misses: [
        { when: { site: 'a.C1' }, msg: 'In that molecule the carbonyl carbon sits between two carbons. The $\\ce{OH}$ is on the carbon next to it.' },
        { when: { site: 'b.C1' }, msg: 'In that molecule the carbonyl carbon holds a hydrogen. The $\\ce{OH}$ is on the carbon next to it.' }
      ],
      hints: ['Look for the $\\ce{OH}$ in each molecule.', 'Compare which carbon holds the $\\ce{OH}$ with which carbon holds the double bond to oxygen.', 'In a carboxylic acid one carbon holds both oxygens.'],
      reward: { text: 'Here one carbon holds both the double-bonded oxygen and the $\\ce{OH}$. The other two are a ketone and an aldehyde that also have an alcohol group.' },
      slips: [{ payload: { sites: ['a.C1'] } }, { payload: { sites: ['b.C1'] } }]
    },
    {
      idea: 'samegroup', title: 'An Oxygen at Each End', kind: 'pick', touch: ['atom'], one: true,
      lead: [
        { text: 'Reactions happen at the groups. A group reacts much the same way in a small molecule and in a large one, so any molecule can be read one group at a time.', mols: { m: 'CCCCCCO' }, cloud: false },
        { text: 'An oxygen joined to two carbons by single bonds is an **ether**, $\\smiles{*O*}$.', mols: { m: 'CCOC' }, cloud: false }
      ],
      mols: { a: 'COCCCO' },
      prompt: 'A strong base takes one proton from this molecule. Which hydrogen does it take?',
      answer: { sites: ['a.O2h1'] },
      misses: [
        { when: p => /^a\.C\d+h/.test(p.sites[0]), msg: 'Without that proton, the negative charge would sit on carbon, which pulls on electrons less than oxygen does.' },
        { when: { site: 'a.O1' }, msg: 'That oxygen is joined to two carbons and holds no hydrogen at all.' },
        { when: { site: 'a.O2' }, msg: 'That is an oxygen. The question asks for a hydrogen.' },
        { when: p => /^a\.C\d+$/.test(p.sites[0]), msg: 'That is a carbon. The question asks for a hydrogen.' }
      ],
      hints: ['Look at the two oxygens and what each is joined to.', 'Compare where the negative charge would sit after each hydrogen is taken.', 'The base takes the hydrogen whose bond leaves its pair on the atom that pulls hardest.'],
      reward: { text: 'The alcohol gave up its proton, as any alcohol would. The ether at the other end has no hydrogen on oxygen, so it took no part.' },
      slips: [{ payload: { sites: ['a.C1h1'] } }, { payload: { sites: ['a.O1'] } }, { payload: { sites: ['a.C4h1'] } }]
    },
    {
      idea: 'samegroup', title: 'A Scent Molecule', kind: 'pick', touch: ['atom'], one: true, view: D,
      mols: { a: 'CC(C)(O)CCCC1=CCC(C=O)CC1' },
      prompt: 'Strong acid takes water out of this scent molecule. Which carbon is left with a positive charge?',
      answer: { sites: ['a.C2'] },
      misses: [
        { when: { site: 'a.C11' }, msg: 'That oxygen is held by a double bond, with no $\\ce{OH}$ there to leave as water.' },
        { when: p => ['a.C7', 'a.C8'].includes(p.sites[0]), msg: 'That carbon is part of an alkene. It has no oxygen to lose.' },
        { when: p => /^a\.O/.test(p.sites[0]), msg: 'That is an oxygen. The question asks which carbon is left with the charge.' },
        { when: p => /^a\.C/.test(p.sites[0]), msg: 'That carbon holds no oxygen, so no water can leave from it.' }
      ],
      hints: ['Look for the group that acid can turn into water.', 'Compare the two oxygens and how each is joined to its carbon.', 'The proton goes on an alcohol, water leaves, and the carbon that held it is short of a pair.'],
      reward: { text: 'The alcohol lost water and left a carbocation with three carbon neighbors, just as it would in a small molecule.' },
      slips: [{ payload: { sites: ['a.C11'] } }, { payload: { sites: ['a.C7'] } }, { payload: { sites: ['a.C4'] } }]
    },
    {
      idea: 'readily', title: 'Who Stands Beside It', kind: 'rank', touch: ['molecule'], stack: true, cloud: false,
      lead: [
        { text: 'Oxygen pulls electrons away from a carbonyl carbon, so that carbon can take a pair from a nucleophile. How readily it does so depends on its neighbors.', mols: { m: 'CCC=O' } },
        { text: 'Carbon neighbors share some electrons with it, as they do with a carbocation. That lowers its energy, so it reacts less readily. Large neighbors also stand in the way.', mols: { m: 'CCC(=O)C(C)C' }, cloud: false }
      ],
      mols: { a: 'CC=O', b: 'C=O', c: 'CC(C)=O' }, tagsAfter: { a: '51%', b: '99.9%', c: '0.1%' },
      prompt: 'Tap these from the carbonyl that takes a pair most readily to the one that takes it least readily.',
      answer: { sites: ['b.C1', 'a.C1', 'c.C1'] },
      misses: [
        { when: { first: 'c.C1' }, msg: 'The first one you tapped has a carbon on each side of its carbonyl.' },
        { when: { first: 'a.C1' }, msg: 'The first one you tapped has one carbon beside its carbonyl. Another molecule has none.' },
        { when: { first: 'b.C1' }, msg: 'The first one is right. In the other two, count the carbons beside the carbonyl.' }
      ],
      hints: ['Look at what each carbonyl carbon is joined to.', 'Compare how many carbons stand beside it in each molecule.', 'Every carbon neighbor lowers the energy of the carbonyl and makes it slower to react.'],
      reward: { text: 'Each carbon neighbor makes the carbonyl less ready to react. The numbers show how much of each has taken a pair from water when dissolved in it.' },
      slips: [{ payload: { sites: ['c.C1', 'a.C1', 'b.C1'] } }, { payload: { sites: ['a.C1', 'b.C1', 'c.C1'] } }, { payload: { sites: ['b.C1', 'c.C1', 'a.C1'] } }]
    },
    {
      idea: 'readily', title: 'Two Ketones Compared', kind: 'pick', touch: ['atom'], one: true, hide: ['map'],
      mols: { a: 'CC(=O)CCCC(=O)C(F)(F)F' },
      prompt: 'Which carbon in this molecule takes a pair most readily from a nucleophile?',
      answer: { sites: ['a.C6'] },
      misses: [
        { when: { site: 'a.C2' }, msg: 'That is a carbonyl carbon, but the carbons beside it hold only hydrogen and carbon. Check the neighbors of the other one.' },
        { when: { site: 'a.C7' }, msg: 'That carbon is short of electrons, but it has four single bonds. Fluorine is a poor leaving group, so it has no room for a new pair.' },
        { when: p => /^a\.(O|F)/.test(p.sites[0]), msg: 'That atom pulls electrons toward itself. A pair goes to a place that is short of electrons.' },
        { when: p => /^a\./.test(p.sites[0]), msg: 'Nothing pulls electrons away from that atom, and it has no pi bond that could move to make room.' }
      ],
      hints: ['Look at the two carbonyl carbons and at the carbons beside them.', 'Compare what those neighboring carbons are joined to.', 'A neighbor that pulls electrons away leaves the carbonyl carbon even shorter of them.'],
      reward: { text: 'Three fluorines pull electrons through the carbon next door, so this carbonyl carbon is the shorter of electrons and takes a pair more readily.' },
      slips: [{ payload: { sites: ['a.C2'] } }, { payload: { sites: ['a.C7'] } }, { payload: { sites: ['a.O2'] } }]
    },
    {
      idea: 'samegroup', title: 'Read a Medicine', kind: 'rank', touch: ['atom'], view: D, cloud: false,
      mols: { a: 'CCCNCC(O)COC1=CC=CC=C1C(=O)CCC2=CC=CC=C2' },
      prompt: 'Tap four atoms of this heart medicine in order: the ketone\'s oxygen, the ether\'s, the alcohol\'s, and then the amine\'s nitrogen.',
      answer: { sites: ['a.O3', 'a.O2', 'a.O1', 'a.N1'] },
      misses: [
        { when: p => p.sites.some(s => /^a\.C/.test(s)), msg: 'One of the atoms you tapped is a carbon. The question asks for three oxygens and a nitrogen.' },
        { when: { first: 'a.O2' }, msg: 'The first oxygen you tapped has two single bonds. The oxygen of a ketone has a double bond.' },
        { when: { first: 'a.O1' }, msg: 'The first oxygen you tapped holds a hydrogen. The oxygen of a ketone has a double bond.' },
        { when: { first: 'a.N1' }, msg: 'The first atom you tapped is a nitrogen. The ketone comes first, and it holds oxygen.' },
        { when: { first: 'a.O3' }, msg: 'The first one is right. For the next two, see whether each oxygen is joined to two carbons or to a carbon and a hydrogen.' }
      ],
      hints: ['Look at the three oxygens first.', 'Compare how many bonds each makes, and to what.', 'A ketone has a double bond to oxygen, an ether has two carbons on oxygen, and an alcohol has a hydrogen there.'],
      reward: { text: 'Four groups, each read by itself. The two rings do not hide them, and each group reacts as it would in a molecule of its own.' },
      slips: [{ payload: { sites: ['a.O2', 'a.O3', 'a.O1', 'a.N1'] } }, { payload: { sites: ['a.O3', 'a.O1', 'a.O2', 'a.N1'] } }, { payload: { sites: ['a.O1', 'a.O2', 'a.O3', 'a.N1'] } }]
    }
  ]
};
