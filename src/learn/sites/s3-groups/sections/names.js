/**
 * Section 2, From a Name to a Structure. The one part of Thornmere where names are the subject (`naming`): a name is given and the molecule is
 * picked or drawn. No stage asks for a name. Names follow the 2013 IUPAC recommendations, with the number just before the ending it belongs to.
 * "Ethyl methyl sulfide" and its kind are the names still in everyday use. \u2060 after a hyphen keeps a name on one line.
 */
const D = 'drawing';

export default {
  id: 'names', naming: true,
  stages: [
    {
      idea: 'naming', title: 'Read It in Parts', kind: 'pick', touch: ['molecule'], one: true, view: D, stack: true,
      lead: [
        { text: 'A name is read in parts. The first part counts the carbons of the main chain: meth 1, eth 2, prop 3, but 4, pent 5, hex 6, hept 7, oct 8.', mols: { a: 'CCCCCC' }, view: D },
        { text: 'The ending says what the chain holds: -ane single bonds only, -ene a double bond, -yne a triple bond, -ol an alcohol, -amine an amine, -al an aldehyde, -one a ketone, -oic acid a carboxylic acid.', mols: { a: 'CCCO', b: 'CCC=O', c: 'CCC(=O)O' }, view: D, stack: true, tags: { a: 'propanol', b: 'propanal', c: 'propanoic acid' } },
        { text: 'A number stands just before the part it belongs to. Number the carbons from the end that gives the ending the lowest number. This is hexan-2-one: six carbons, with a ketone at carbon 2.', mols: { a: 'CC(=O)CCCC' }, view: D, mark: { 'a.C1': '1', 'a.C2': '2', 'a.C3': '3', 'a.C4': '4', 'a.C5': '5', 'a.C6': '6' } }
      ],
      mols: { a: 'CC(=O)CCC', b: 'CCCCC=O', c: 'CCC(=O)CC', d: 'CCC(=O)CCC' },
      prompt: 'Which of these molecules is pentan-\u20603-\u2060one?',
      answer: { sites: ['c.C1'] },
      misses: [
        { when: { site: 'a.C1' }, msg: 'That is a ketone with five carbons, but its carbonyl is at carbon 2, counted from the nearer end.' },
        { when: { site: 'b.C1' }, msg: 'That carbonyl is at the end of the chain and holds a hydrogen. A name for it would end in -al.' },
        { when: { site: 'd.C1' }, msg: 'That chain has six carbons. Count them again, the carbonyl carbon included.' }
      ],
      hints: ['Split the name into its first part, its number and its ending.', 'Count the carbons of each chain, and compare the count with the first part of the name.', 'Number each chain from the end nearer to the carbonyl, and see where the carbonyl falls.'],
      reward: { text: 'Five carbons, a carbonyl between two of them, and the carbonyl at carbon 3. From either end it is the same number here.' },
      slips: [{ payload: { sites: ['a.C1'] } }, { payload: { sites: ['b.C1'] } }, { payload: { sites: ['d.C1'] } }]
    },
    {
      idea: 'naming', title: 'A Branch on the Chain', kind: 'sketch',
      lead: [
        { text: 'A carbon group off the main chain is a branch. It stands in front of the name with an ending of its own: methyl for one carbon, ethyl for two, propyl for three. Its number is the carbon that holds it.', mols: { a: 'CC(O)C(CC)CC' }, view: D, tags: { a: '3-ethylpentan-2-ol' } },
        { text: 'Two or three branches of one kind are counted: di for two, tri for three. Each still has its number. A halogen is written the same way, as chloro or bromo.', mols: { a: 'CC(C)CC(C)C=O' }, view: D, tags: { a: '2,4-dimethylpentanal' } }
      ],
      prompt: 'Draw the molecule with this name: 4-\u2060methylpentan-\u20602-\u2060one.',
      answer: { smiles: 'CC(=O)CC(C)C' },
      misses: [
        { when: p => ['CC(=O)C(C)CC', 'CCC(C)C(C)=O'].includes(p.smiles), msg: 'Your branch is at carbon 3. Count from the end nearer to the carbonyl, and move the branch one carbon along.' },
        { when: p => p.smiles === 'CC(=O)CCCC', msg: 'Your chain has all six carbons in a row. The main chain has five, and the sixth is a branch.' }
      ],
      hints: ['Draw the main chain first, and count its carbons against the middle of the name.', 'Put the ending on next, then number the chain from the end nearer to it.', 'The branch goes on last, at the carbon its own number names.'],
      reward: { text: 'Main chain, ending, then branch. Five carbons in a row, the carbonyl at carbon 2, and one more carbon at carbon 4.' },
      slips: [{ payload: { smiles: 'CC(=O)C(C)CC' } }, { payload: { smiles: 'CC(=O)CCCC' } }, { payload: { smiles: 'CC(O)CC(C)C' } }]
    },
    {
      idea: 'family', title: 'Which Carbon Is Number 5?', kind: 'pick', touch: ['atom'], one: true, view: D,
      lead: [
        { text: 'Only one group can have the ending. From first choice to last: carboxylic acid, aldehyde, ketone, alcohol, amine. The others go in front as prefixes: oxo for a C=O, hydroxy for OH, amino for an amine.', mols: { a: 'O=CCC(C)O' }, view: D, tags: { a: '3-hydroxybutanal' } }
      ],
      mols: { a: 'CC(=O)CCCC(=O)O' },
      prompt: 'This is 5-\u2060oxohexanoic acid. Which carbon does the number 5 stand for?',
      answer: { sites: ['a.C2'] },
      misses: [
        { when: { site: 'a.C5' }, msg: 'That is the fifth carbon from the left. The numbers start from the group that has the ending.' },
        { when: { site: 'a.C6' }, msg: 'That carbon holds both oxygens of the acid. It is where the count starts, so it is carbon 1.' },
        { when: p => /^a\.O/.test(p.sites[0]), msg: 'That is an oxygen. The numbers belong to the carbons of the chain.' },
        { when: p => /^a\.C[134]$/.test(p.sites[0]), msg: 'That carbon has single bonds only. The word after the 5 says that its carbon holds a double bond to oxygen.' }
      ],
      hints: ['Look for the two carbons with a double bond to oxygen, and say which group each one belongs to.', 'Compare the two groups: which of them gives the name its ending?', 'The group with the ending has the lower number, so the count runs away from it.'],
      reward: { text: 'The acid gives the ending, so its carbon is number 1. Counting from there, the carbonyl of the ketone is carbon 5.' },
      slips: [{ payload: { sites: ['a.C5'] } }, { payload: { sites: ['a.C6'] } }, { payload: { sites: ['a.C3'] } }]
    },
    {
      idea: 'cousins', title: 'The Carbon That Counts', kind: 'sketch',
      lead: [
        { text: 'A molecule with a triple bond from carbon to nitrogen, $\\smiles{*C#N}$, is a **nitrile**. Its name is the name of the whole chain with -nitrile after it. The carbon that holds nitrogen is in that chain, as carbon 1.', mols: { a: 'CCCC#N' }, view: D, tags: { a: 'butanenitrile' } }
      ],
      prompt: 'Draw the molecule with this name: 3-\u2060methylbutanenitrile.',
      answer: { smiles: 'CC(C)CC#N' },
      misses: [
        { when: p => p.smiles.split('C').length - 1 === 6 && /N/.test(p.smiles), msg: 'Your drawing has six carbons. The carbon that holds nitrogen is already counted in "butane".' },
        { when: p => ['CCC(C)C#N', 'CC(C#N)CC'].includes(p.smiles), msg: 'Your branch is on the carbon next to the nitrile carbon. That one is carbon 2.' }
      ],
      hints: ['Count how many carbons the chain and the branch need together.', 'The carbon with the triple bond is one end of the chain, so compare it with the carbonyl carbon of an acid.', 'Number the chain from that carbon, then place the branch.'],
      reward: { text: 'Four carbons in the chain, the one on nitrogen among them, and a branch at carbon 3. That makes five carbons in all.' },
      slips: [{ payload: { smiles: 'CC(C)CCC#N' } }, { payload: { smiles: 'CCC(C)C#N' } }, { payload: { smiles: 'CC(C)CCN' } }]
    },
    {
      idea: 'cousins', title: 'Two Acids, One Water Less', kind: 'pick', touch: ['molecule'], one: true, view: D, stack: true,
      lead: [
        { text: 'If two carboxylic acids are joined and a water is taken out, what is left is an **anhydride**, $\\smiles{*C(=O)OC(*)=O}$: one oxygen between two carbonyl carbons. It is named for its acid.', mols: { a: 'CC(=O)OC(C)=O' }, view: D, tags: { a: 'ethanoic anhydride' } }
      ],
      mols: { a: 'CCC(=O)OCCC', b: 'CCCC(=O)OC(=O)CCC', c: 'CCC(=O)CC(=O)CC', d: 'CCC(=O)OC(=O)CC' },
      prompt: 'Which of these molecules is propanoic anhydride?',
      answer: { sites: ['d.C1'] },
      misses: [
        { when: { site: 'a.C1' }, msg: 'Only one side of that oxygen leads to a carbonyl carbon. Two acids would leave one on each side.' },
        { when: { site: 'b.C1' }, msg: 'That is an anhydride, but of an acid with four carbons. Count the carbons on one side of the middle oxygen.' },
        { when: { site: 'c.C1' }, msg: 'Two carbonyls stand there, but a carbon is between them and not an oxygen.' }
      ],
      hints: ['Look for an oxygen that stands between two carbonyl carbons.', 'The name gives the acid, so count the carbons on each side of that oxygen.', 'Each half keeps every carbon of the acid it came from.'],
      reward: { text: 'Each half has three carbons, its carbonyl carbon included, so both came from propanoic acid.' },
      slips: [{ payload: { sites: ['a.C1'] } }, { payload: { sites: ['b.C1'] } }, { payload: { sites: ['c.C1'] } }]
    },
    {
      idea: 'cousins', title: 'Sulfur in Place of Oxygen', kind: 'sketch', extra: ['S'],
      lead: [
        { text: 'Sulfur stands right below oxygen and makes the same kinds of group. With sulfur in place of the oxygen of an alcohol the molecule is a **thiol**. With sulfur between two carbons, as in an ether, it is a **sulfide**.', mols: { a: 'CCS', b: 'CCSC' }, view: D, stack: true, tags: { a: 'ethanethiol', b: 'ethyl methyl sulfide' } },
        { text: 'When the main chain closes into a ring, cyclo goes in front of its name. Counting starts at the carbon that holds the ending, and goes round the way that gives the branch the lower number.', mols: { a: 'OC1CCCC1C' }, view: D, tags: { a: '2-methylcyclopentan-1-ol' } }
      ],
      prompt: 'Draw the molecule with this name: 3-\u2060methylcyclohexane-\u20601-\u2060thiol.',
      answer: { smiles: 'CC1CCCC(S)C1' },
      misses: [
        { when: p => /O/.test(p.smiles), msg: 'Your drawing has an oxygen. The ending says which atom stands in its place.' },
        { when: p => !/\d/.test(p.smiles), msg: 'Your drawing has no ring. Draw the six carbons, then use Join on the two ends.' }
      ],
      hints: ['Start with the ring: count its carbons, then join the two ends.', 'The carbon that holds sulfur is carbon 1, so count from there to the branch.', 'The branch is two corners away from sulfur, not next to it.'],
      reward: { text: 'Six carbons in the ring, $\\ce{SH}$ on carbon 1, and a branch two corners along. Going round the other way would call that corner 5, so 3 is used.' },
      slips: [{ payload: { smiles: 'CC1CCCCC1S' } }, { payload: { smiles: 'CC1CCC(S)CC1' } }, { payload: { smiles: 'CC1CCCC(O)C1' } }]
    },
    {
      idea: 'naming', title: 'Five Parts in One Name', kind: 'sketch',
      prompt: 'Draw the molecule with this name: 3-\u2060ethyl-\u20604-\u2060hydroxyhex-\u20605-\u2060en-\u20602-\u2060one.',
      answer: { smiles: 'CC(=O)C(CC)C(O)C=C' },
      misses: [
        { when: p => p.smiles && !/=C|C=/.test(p.smiles.replace(/=O|O=/g, '')), msg: 'Your drawing has no double bond between carbons. The "en" in the middle of the name asks for one, and the number before it says where it starts.' },
        { when: p => ['CC(=O)C(O)C(CC)C=C', 'C=CC(CC)C(O)C(C)=O'].includes(p.smiles), msg: 'The branch and the $\\ce{OH}$ have changed places. Check the number in front of each.' }
      ],
      hints: ['Find the main chain in the name first, and number it from the end nearer to the ketone.', 'Take the other parts one at a time, each with the number in front of it.', 'The number of a double bond names its first carbon, so it runs from there to the next.'],
      reward: { text: 'Six carbons, a ketone at 2, a branch at 3, an $\\ce{OH}$ at 4 and a double bond from 5 to 6. The ketone outranks the alcohol, so it has the ending.' },
      slips: [{ payload: { smiles: 'CC(=O)C(O)C(CC)C=C' } }, { payload: { smiles: 'CC(=O)C(CC)C(O)CC' } }, { payload: { smiles: 'CC(=O)C(C)C(O)C=C' } }]
    }
  ]
};
